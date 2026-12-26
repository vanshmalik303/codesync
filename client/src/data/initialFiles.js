// Predefined workspace files following the local file model:
// { id, name, language, content }
export const INITIAL_FILES = [
  {
    id: 'file-1',
    name: 'index.js',
    language: 'javascript',
    content: `function greet(name) {
  return \`Hello, \${name}! Welcome to CodeSync.\`;
}

console.log(greet('Developer'));
`,
  },
  {
    id: 'file-2',
    name: 'utils.py',
    language: 'python',
    content: `def add_numbers(a, b):
    return a + b

print(add_numbers(3, 5))
`,
  },
  {
    id: 'file-3',
    name: 'index.html',
    language: 'html',
    content: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>CodeSync Demo</title>
  </head>
  <body>
    <h1>Hello CodeSync</h1>
  </body>
</html>
`,
  },
  {
    id: 'file-4',
    name: 'styles.css',
    language: 'css',
    content: `body {
  margin: 0;
  font-family: sans-serif;
  background: #141418;
  color: #e4e4e7;
}
`,
  },
];
