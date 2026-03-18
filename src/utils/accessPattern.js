class AccessEngine {
  constructor({
    code,
    rules,
    severity = "error",
    httpStatus = 400,
    userMessageKey,
    internalMessage,
    metadata = {},
  }) {
    this.code = code;
    this.rules = rules;
    this.severity = severity;
    this.httpStatus = httpStatus;
    this.userMessageKey = userMessageKey;
    this.internalMessage = internalMessage;
    this.metadata = metadata;
  }

  evaluate(context) {
    const failures = [];

    for (const rule of this.rules) {
      const result = rule.validate(context);

      if (!result.allowed) {
        if (this.mode === "failFast") {
          return result;
        }

        failures.push(result.reason);
      }
    }

    if (failures.length > 0) {
      return { allowed: false, reasons: failures };
    }

    return { allowed: true };
  }
}

export default AccessEngine;
