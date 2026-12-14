// Shared paging for list endpoints: ?page=2&limit=20
// (page and limit are already validated by paginationQuery in validationMiddleware.)
function getSkip({ page, limit }) {
  return (page - 1) * limit;
}

function pageResult(items, total, { page, limit }) {
  return { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

module.exports = { getSkip, pageResult };
