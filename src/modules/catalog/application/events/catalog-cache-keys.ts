export const CATALOG_PRODUCTS_GENERATION_KEY = 'catalog:products:gen';
export const CATALOG_CATEGORIES_KEY = 'catalog:categories:all';

export function productListCacheKey(
  generation: number,
  fingerprint: string,
): string {
  return `catalog:products:list:v${generation}:${fingerprint}`;
}
