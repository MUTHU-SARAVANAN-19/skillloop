// Makes user text safe to use inside a MongoDB regex search ("c++" -> "c\+\+").
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = escapeRegex;
