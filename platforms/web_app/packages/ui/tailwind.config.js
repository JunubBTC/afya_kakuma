/* Ocean Beacon Design System Tailwind Config */
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom base styles */
@layer base {
  :root {
    --mya: #0D3C72;
    --betta-blue: #086981;
    --turquoise: #0FA985;
    --juliette: #EAD134;
    --white: #FFFFFF;
    --black: #000000;
    --dark-gray: #333333;
    --light-gray: #F5F5F5;
    --white-smoke: #F8F8F8;
  }

  * {
    box-sizing: border-box;
  }

  body {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background-color: var(--white);
    color: var(--mya);
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  /* Prevent gray backgrounds */
  .bg-gray,
  .bg-gray-100,
  .bg-gray-200,
  .bg-gray-300,
  .bg-gray-400,
  .bg-gray-500,
  .bg-gray-600,
  .bg-gray-700,
  .bg-gray-800,
  .bg-gray-900 {
    background-color: var(--white) !important;
  }

  /* Ensure no gradients */
  .gradient-custom,
  .bg-gradient,
  .from-blue-500,
  .to-green-500 {
    background: var(--white) !important;
    background-image: none !important;
  }
}

/* Custom button utilities */
@layer components {
  .btn-primary {
    @apply py-2 px-4 bg-betta-blue text-white font-medium rounded hover:bg-turquoise focus:outline-none focus:ring-2 focus:ring-mya focus:ring-offset-2;
  }

  .btn-secondary {
    @apply py-2 px-4 bg-white text-mya border-2 border-mya rounded hover:bg-mya hover:text-white focus:outline-none focus:ring-2 focus:ring-mya focus:ring-offset-2;
  }

  .btn-success {
    @apply py-2 px-4 bg-turquoise text-white font-medium rounded hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-turquoise focus:ring-offset-2;
  }

  .btn-warning {
    @apply py-2 px-4 bg-juliette text-mya font-medium rounded hover:bg-opacity-80 focus:outline-none focus:ring-2 focus:ring-juliette focus:ring-offset-2;
  }

  .btn-danger {
    @apply py-2 px-4 bg-red-600 text-white font-medium rounded hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2;
  }

  .btn-icon {
    @apply p-2 rounded hover:bg-light-gray focus:outline-none focus:ring-2 focus:ring-offset-2;
  }

  .badge-primary {
    @apply inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded bg-betta-blue text-white;
  }

  .badge-success {
    @apply inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded bg-turquoise text-white;
  }

  .badge-warning {
    @apply inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded bg-juliette text-mya;
  }

  .badge-danger {
    @apply inline-flex items-center px-2.5 py-1.5 text-xs font-medium rounded bg-red-500 text-white;
  }

  .input-field {
    @apply w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-betta-blue focus:border-betta-blue;
  }

  .label-field {
    @apply block text-mya text-sm font-medium mb-1;
  }

  .card {
    @apply bg-white rounded-lg shadow-sm p-6;
  }

  .alert-info {
    @apply bg-blue-50 border-l-4 border-benta-blue text-mya p-3 rounded;
  }

  .alert-success {
    @apply bg-green-50 border-l-4 border-green-500 text-turquoise p-3 rounded;
  }

  .alert-warning {
    @apply bg-yellow-50 border-l-4 border-juliette text-juliette p-3 rounded;
  }

  .alert-danger {
    @apply bg-red-50 border-l-4 border-red-500 text-red-600 p-3 rounded;
  }
}