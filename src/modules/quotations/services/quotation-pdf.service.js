import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { v2 as cloudinary } from "cloudinary";
import { existsSync } from "node:fs";
import Quotation from "../models/quotation.model.js";

function configureCloudinary() {
  const credentials = {
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  };
  if (!credentials.cloud_name || !credentials.api_key || !credentials.api_secret) {
    throw Object.assign(new Error("CLOUDINARY_NOT_CONFIGURED"), {
      status: 503,
      code: "CLOUDINARY_NOT_CONFIGURED",
    });
  }
  cloudinary.config(credentials);
}

function getExecutablePath() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH) {
    return Promise.resolve(process.env.PUPPETEER_EXECUTABLE_PATH);
  }

  if (process.platform === "win32") {
    const candidates = [
      process.env.PROGRAMFILES && `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
      process.env["PROGRAMFILES(X86)"] && `${process.env["PROGRAMFILES(X86)"]}\\Google\\Chrome\\Application\\chrome.exe`,
      process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
      process.env["PROGRAMFILES(X86)"] && `${process.env["PROGRAMFILES(X86)"]}\\Microsoft\\Edge\\Application\\msedge.exe`,
    ].filter(Boolean);
    const localBrowser = candidates.find((path) => existsSync(path));
    if (localBrowser) return Promise.resolve(localBrowser);
    throw Object.assign(new Error("LOCAL_CHROMIUM_NOT_FOUND"), {
      status: 503,
      code: "LOCAL_CHROMIUM_NOT_FOUND",
    });
  }

  return chromium.executablePath();
}

let browserPromise;
function getBrowser() {
  if (!browserPromise) {
    const executablePath = getExecutablePath();
    browserPromise = executablePath.then((path) =>
      puppeteer.launch({
        args:
          process.platform === "linux" && !process.env.PUPPETEER_EXECUTABLE_PATH
            ? chromium.args
            : process.platform === "win32"
              ? ["--no-sandbox", "--disable-gpu", "--disable-software-rasterizer"]
              : [],
        defaultViewport: chromium.defaultViewport,
        executablePath: path,
        headless: true,
      }).then((browser) => {
        browser.once("disconnected", () => { browserPromise = undefined; });
        return browser;
      }),
    ).catch((error) => {
      browserPromise = undefined;
      throw error;
    });
  }
  return browserPromise;
}

function logStep(id, step, startedAt) {
  console.info(JSON.stringify({ event: "quotation.pdf", quotationId: id, step, durationMs: Date.now() - startedAt }));
}

function upload(buffer, publicId) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { resource_type: "image", format: "pdf", public_id: publicId },
      (error, result) => error ? reject(error) : resolve(result),
    );
    stream.end(buffer);
  });
}

function filenamePart(value) {
  return value
    .trim()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

function buildPdfPublicId(quotation, timestamp) {
  const isArabic = quotation.language === "ar";
  const primaryName = filenamePart(
    isArabic
      ? quotation.customerSnapshot?.companyNameAr || ""
      : quotation.customerSnapshot?.companyNameEn || "",
  );
  const fallbackName = filenamePart(
    isArabic
      ? quotation.customerSnapshot?.companyNameEn || ""
      : quotation.customerSnapshot?.companyNameAr || "",
  );
  const companyName = primaryName || fallbackName || "Company";
  const language = isArabic ? "AR" : "EN";
  const filename = `${quotation.quotationNumber}-${companyName}-${language}`;
  return `technopneumatic/quotations/${quotation._id}-${timestamp}/${filename}`;
}

export async function generateQuotationPdf(id, html) {
  configureCloudinary();
  const origins = (process.env.CLIENT_URL?.split(",") || [])
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      try {
        return new URL(value).origin;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  if (process.env.NODE_ENV !== "production") {
    origins.push("http://localhost:3000", "http://localhost:5173");
  }
  if (!origins.length) throw Object.assign(new Error("PDF_CLIENT_ORIGIN_MISSING"), { status: 503, code: "PDF_CLIENT_ORIGIN_MISSING" });
  const sourceQuotation = await Quotation.findById(id).lean();
  if (!sourceQuotation) throw Object.assign(new Error("QUOTATION_NOT_FOUND"), { status: 404, code: "QUOTATION_NOT_FOUND" });
  const browserStarted = Date.now();
  let browser;
  try {
    browser = await getBrowser();
  } catch (error) {
    browserPromise = undefined;
    throw error;
  }
  logStep(id, "browserLaunch", browserStarted);
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 794, height: 1123 });
    await page.setJavaScriptEnabled(false);
    await page.emulateMediaType("print");
    await page.setRequestInterception(true);
    page.on("request", (request) => {
      let allowed = false;
      try { allowed = origins.includes(new URL(request.url()).origin); } catch { /* block invalid URLs */ }
      if (allowed) request.continue(); else request.abort();
    });
    const renderStarted = Date.now();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    logStep(id, "renderAndFonts", renderStarted);
    const pdfStarted = Date.now();
    const buffer = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
    });
    logStep(id, "pdfGeneration", pdfStarted);
    const uploadStarted = Date.now();
    const uploaded = await upload(
      buffer,
      buildPdfPublicId(sourceQuotation, Date.now()),
    );
    logStep(id, "cloudinaryUpload", uploadStarted);
    const saveStarted = Date.now();
    const previousPublicId = sourceQuotation.pdf?.publicId;
    const generatedAt = new Date();
    let quotation;
    try {
      quotation = await Quotation.findByIdAndUpdate(id, {
        $set: { pdf: { url: uploaded.secure_url, publicId: uploaded.public_id, generatedAt } },
      }, { new: true, runValidators: true }).lean();
    } catch (error) {
      await cloudinary.uploader.destroy(uploaded.public_id, { resource_type: "image" });
      throw error;
    }
    if (!quotation) throw Object.assign(new Error("QUOTATION_NOT_FOUND"), { status: 404, code: "QUOTATION_NOT_FOUND" });
    if (previousPublicId && previousPublicId !== uploaded.public_id) {
      await cloudinary.uploader.destroy(previousPublicId, { resource_type: "image" }).catch((error) => {
        console.warn(JSON.stringify({ event: "quotation.pdf.cleanupFailed", quotationId: id, message: error.message }));
      });
    }
    logStep(id, "pdfMetadataDb", saveStarted);
    return { quotation, url: uploaded.secure_url };
  } finally {
    await page.close();
  }
}
