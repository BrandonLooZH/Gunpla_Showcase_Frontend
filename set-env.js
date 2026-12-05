const fs = require('fs');
const dir = 'src/app/services';

fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(
  `${dir}/environment.ts`,
  `export const environment = {
  production: true,
  apiUrl: '${process.env.API_URL}',
};
`,
);
