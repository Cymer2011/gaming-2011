const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(value) {
  return typeof value === "string" && value.trim().length <= 254 && EMAIL_RE.test(value.trim());
}

export function validateContact(body) {
  body = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const errors = {};

  if (!validateEmail(body.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 80) {
    errors.name = "Please enter your name.";
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 10 || message.length > 5000) {
    errors.message = "Please write between 10 and 5000 characters.";
  }

  if (!['playtest', 'co-dev', 'publishing', 'art'].includes(body.category)) {
    errors.category = "Please choose a valid inquiry category.";
  }
  if (body.budgetRange !== undefined && body.budgetRange !== "" && !["under-5k", "5k-15k", "15k-50k", "50k-plus", "not-specified"].includes(body.budgetRange)) {
    errors.budgetRange = "Please choose a valid budget range.";
  }
  if (body.timeline !== undefined && body.timeline !== "" && !["flexible", "1-3-months", "3-6-months", "6-plus-months"].includes(body.timeline)) {
    errors.timeline = "Please choose a valid timeline.";
  }

  return errors;
}

export function validateRegister(body) {
  body = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const errors = {};

  if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 60) {
    errors.name = "Please enter your name.";
  }

  if (!validateEmail(body.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (typeof body.password !== "string" || body.password.length < 8 || body.password.length > 128) {
    errors.password = "Password must be between 8 and 128 characters.";
  }

  return errors;
}

export function validateLogin(body) {
  body = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const errors = {};

  if (!validateEmail(body.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (typeof body.password !== "string" || body.password.length === 0 || body.password.length > 128) {
    errors.password = "Please enter your password.";
  }

  return errors;
}
