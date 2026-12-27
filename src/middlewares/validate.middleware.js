const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formattedErrors = {};
  for (const err of result.array()) {
    const field = err.path || err.param || 'general';
    if (!formattedErrors[field]) {
      formattedErrors[field] = [];
    }
    formattedErrors[field].push(err.msg);
  }

  const firstError = result.array()[0]?.msg || 'Data masukan tidak valid.';

  return res.status(422).json({
    success: false,
    message: firstError,
    errors: formattedErrors,
  });
};

module.exports = validate;
