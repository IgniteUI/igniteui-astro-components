/** @type {import("stylelint").Config} */
export default {
  extends: ['ig-design-system/stylelint'],
  ignoreFiles: [
    // Build output.
    'playground/dist/**',
    '**/.astro/**',
    // Stand-ins for demos from other repos, which Sample renders in an iframe.
    'playground/src/pages/mock-demo*.astro',
  ],
};
