import postcss from 'postcss';

// Les assertions portent sur les règles CSS et non sur l'indentation du fichier.
// Les chaînes entre guillemets et les espaces des sélecteurs descendants restent intacts.
function compactTokens(value) {
  return value
    .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[^'"]+/g, (part) => {
      if (part.startsWith("'") || part.startsWith('"')) return part;
      return part
        .replace(/\s+/g, ' ')
        .replace(/\s*,\s*/g, ',')
        .replace(/:\s+/g, ':')
        .replace(/\(\s+/g, '(')
        .replace(/\s+\)/g, ')');
    })
    .trim();
}

export function compactCssForAssertions(source) {
  const root = postcss.parse(source);
  root.walk((node) => {
    node.raws.before = '';
    node.raws.after = '';
    if (node.type === 'decl') {
      node.raws.between = ':';
      node.value = compactTokens(node.value);
    } else if (node.type === 'rule') {
      node.selector = compactTokens(node.selector);
      node.raws.between = '';
      node.raws.semicolon = true;
    } else if (node.type === 'atrule') {
      node.params = compactTokens(node.params);
      node.raws.between = '';
      node.raws.afterName = node.params ? ' ' : '';
    }
  });
  return root.toString().trim();
}
