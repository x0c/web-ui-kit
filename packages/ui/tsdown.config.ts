import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'data-table': 'src/patterns/data-table.tsx',
    'command-palette': 'src/patterns/command-palette.tsx',
    otp: 'src/primitives/input-otp.tsx',
    client: 'src/lib/utils.ts',
  },
  format: ['esm'],
  dts: false,
  clean: true,
  sourcemap: false,
  target: 'es2022',
  fixedExtension: false,
  failOnWarn: true,
  deps: {
    neverBundle: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'lucide-react',
      'sonner',
      'radix-ui',
      'input-otp',
      'class-variance-authority',
      'clsx',
      'tailwind-merge',
      '@tanstack/react-table',
      'cmdk',
    ],
  },
})
