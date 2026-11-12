'use strict';

const { randomUUID } = require('node:crypto');

class ExerciseTodo extends Error {
  constructor(message) { super(message); this.code = 'EXERCISE_TODO'; }
}

function copy(value) { return value === undefined ? undefined : JSON.parse(JSON.stringify(value)); }
function demand(condition, message) { if (!condition) throw new Error(message); }

function validateProduct(product, { persisted = true } = {}) {
  demand(product && typeof product === 'object' && !Array.isArray(product), '商品必须是对象');
  if (persisted) demand(typeof product.id === 'string' && product.id.length > 0, 'id必须是非空字符串');
  demand(typeof product.title === 'string' && product.title.trim().length > 0, 'title不能为空');
  demand(Number.isSafeInteger(product.price_cents) && product.price_cents >= 0, 'price_cents必须是非负整数分');
  demand(product.currency === 'CNY', '演示商品只支持CNY');
  demand(['draft', 'published'].includes(product.status), 'status只能是本系统draft/published');
  demand(['new', 'used', 'unknown'].includes(product.condition), 'condition必须是受支持枚举');
  demand(Array.isArray(product.tags) && product.tags.every(tag => typeof tag === 'string'), 'tags必须是字符串数组');
  demand(Array.isArray(product.images) && product.images.every(image => image && typeof image.id === 'string' && typeof image.url === 'string'), 'images必须是图片引用数组');
  demand(product.facts_confirmed === true, '保存商品前必须确认事实');
  if (product.stock !== undefined && product.stock !== null) demand(Number.isSafeInteger(product.stock) && product.stock >= 0, 'stock必须是非负整数或未知null');
  return product;
}

function createProductStore(initialProducts = []) {
  const rows = new Map(initialProducts.map(product => [product.id, copy(validateProduct(product))]));
  return {
    async get(id) { return copy(rows.get(id) || null); },
    async list() { return [...rows.values()].map(copy); },
    async save(input) {
      const product = copy(input);
      if (!product.id) product.id = randomUUID();
      validateProduct(product);
      rows.set(product.id, product);
      return copy(product);
    },
    async update(id, patch) {
      if (!rows.has(id)) return null;
      demand(!('id' in patch) || patch.id === id, '更新不能更换商品ID');
      const product = { ...rows.get(id), ...copy(patch), id };
      validateProduct(product);
      rows.set(id, product);
      return copy(product);
    },
    async remove(id) { return rows.delete(id); },
  };
}

module.exports = { ExerciseTodo, copy, demand, validateProduct, createProductStore };
