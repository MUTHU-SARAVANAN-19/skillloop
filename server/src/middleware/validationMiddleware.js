// Checks req.body, req.query and req.params against zod schemas before the controller runs.
// Usage: router.post('/', validate({ body: createSchema }), controller.create)
const { z } = require('zod');
const ApiError = require('../utils/ApiError');

// Reusable rule for MongoDB ids in URLs, e.g. /api/help-requests/:id
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const idParamSchema = z.object({ id: objectId });

// Reusable paging rules for list endpoints: ?page=1&limit=20
const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
};

function validate(schemas) {
  return (req, res, next) => {
    const errors = [];
    req.validated = {};

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;

      const result = schemas[part].safeParse(req[part] || {});
      if (result.success) {
        // Cleaned data: trimmed, converted, and with unknown fields removed.
        req.validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          errors.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, 'Please check the highlighted fields', errors));
    }
    next();
  };
}

module.exports = { validate, objectId, idParamSchema, paginationQuery };
