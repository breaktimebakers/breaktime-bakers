const colors = {
  reset: "\x1b[0m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  cyan: "\x1b[36m",
};

const MAX_URL_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 300;

const truncate = (str, max) => (str.length > max ? `${str.slice(0, max)}…[truncated]` : str);

const getMethodColor = (method) => {
  switch (method) {
    case "GET":
      return colors.green;
    case "POST":
      return colors.blue;
    case "PUT":
    case "PATCH":
      return colors.yellow;
    case "DELETE":
      return colors.red;
    default:
      return colors.cyan;
  }
};

export const requestLogger = (req, res, next) => {
  let responseMessage = "";
  let isJsonResponse = false;
  const startTime = Date.now();

  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);

  res.json = (body) => {
    isJsonResponse = true;
    if (body && typeof body === "object") {
      responseMessage = body.message ?? body.error ?? "";
    }
    return originalJson(body);
  };

  res.send = (body) => {
    // res.json() calls res.send() internally with the stringified body —
    // skip that so we keep only the message, not the whole payload.
    if (!isJsonResponse && typeof body === "string") {
      responseMessage = body;
    }
    return originalSend(body);
  };

  res.on("finish", () => {
    const isSuccess = res.statusCode >= 200 && res.statusCode < 400;
    const requestStatus = isSuccess ? "PASS" : "FAIL";
    const duration = `${Date.now() - startTime}ms`;
    const timestamp = new Date().toLocaleString("en-IN", {
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
    const route = truncate(req.originalUrl, MAX_URL_LENGTH);
    const statusColor = isSuccess ? colors.green : colors.red;
    const methodColor = getMethodColor(req.method);

    // Only failures get a message — successes don't need their payload logged.
    const messagePart = isSuccess
      ? ""
      : ` - ${truncate(String(responseMessage || "No message"), MAX_MESSAGE_LENGTH)}`;

    console.log(
      `${colors.dim}${timestamp}${colors.reset} ` +
        `${statusColor}[${requestStatus}]${colors.reset} ` +
        `${methodColor}${req.method}${colors.reset} ` +
        `${route} ` +
        `${colors.cyan}${res.statusCode}${colors.reset} ` +
        `${colors.dim}${duration}${colors.reset}` +
        messagePart,
    );
  });

  next();
};
