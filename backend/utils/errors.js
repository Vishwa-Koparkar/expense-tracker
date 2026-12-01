// Turns an error into an HTTP response: bad input is a 400, anything else a 500
function sendError(res, error) {
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map((e) =>
      e.name === "CastError" ? `Invalid ${e.path}` : e.message
    );
    return res.status(400).json({ success: false, message: messages.join(", ") });
  }
  if (error.name === "CastError") {
    return res.status(400).json({ success: false, message: `Invalid ${error.path}` });
  }

  // Log the details, but don't expose internals to the client
  console.error(error);
  res.status(500).json({ success: false, message: "Something went wrong" });
}

module.exports = { sendError };
