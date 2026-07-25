const express = require("express");
const axios = require("axios");
const rateLimit = require("express-rate-limit");
const NodeCache = require("node-cache");
const { randomUUID } = require("crypto");
const pino = require("pino");
const pinoHttp = require("pino-http");
const pLimit = require("p-limit");

const app = express();
const logger = pino();
const cache = new NodeCache({
  stdTTL: Number(process.env.CACHE_TTL || 300)
});
const auditLimit = pLimit(5);

app.use(express.json());

app.use(
  pinoHttp({
    logger,
    genReqId: () => randomUUID()
  })
);

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests. Please try again later."
  }
});

app.use(limiter);

app.get("/", (req, res) => {
  res.send(`
    <html>
      <head>
        <title>PagePulse Pro</title>
      </head>
      <body style="font-family:Arial;padding:40px;text-align:center;">
        <h1>🚀 PagePulse Pro</h1>
        <h2>Production URL Audit Service</h2>
        <p>Try:</p>
        <code>/audit?url=https://google.com</code>
        <hr>
        <footer>
          Built for
          <a href="https://digitalheroesco.com" target="_blank">
            Digital Heroes Training Task
          </a>
        </footer>
      </body>
    </html>
  `);
});

app.get("/audit", async (req, res) => {
  const requestId = req.id;
  const url = req.query.url;

  if (!url) {
    return res.status(400).json({
      requestId,
      success: false,
      error: "Please provide a URL."
    });
  }

  try {
    new URL(url);
  } catch {
    return res.status(400).json({
      requestId,
      success: false,
      error: "Invalid URL format."
    });
  }

  const cached = cache.get(url);

  if (cached) {
    return res.json({
      requestId,
      cached: true,
      ...cached
    });
  }

  try {
    const start = Date.now();

    const response = await auditLimit(() =>
  axios.get(url, {
    timeout: 5000
  })
);
    const result = {
      success: true,
      url,
      status: response.status,
      responseTime: `${Date.now() - start} ms`,
      server: response.headers.server || "Unknown",
      contentType: response.headers["content-type"] || "Unknown",
      timestamp: new Date().toISOString()
    };

    cache.set(url, result);

    res.json({
      requestId,
      cached: false,
      ...result
    });

  } catch (err) {
    res.status(500).json({
      requestId,
      success: false,
      error: "Audit failed",
      message: err.message
    });
  }
});

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
  });
}

module.exports = app;
