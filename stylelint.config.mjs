/** @type {import("stylelint").Config} */
export default {
  extends: ['ig-design-system/stylelint'],
  // Build output.
  ignoreFiles: ['playground/dist/**', '**/.astro/**'],
};
