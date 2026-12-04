/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require('fs');
const path = require('path');

// Read the source data
const sourceData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../mockdata/product_list.json'), 'utf8')
);

// Type mapping
const typeMapping = {
  'scientific': { id: 3, name: 'Scientific Calculator' },
  'handy': { id: 1, name: 'Handy Calculator' },
  'desktop': { id: 2, name: 'Desktop Calculator' }
};

// Transform the data
const transformedData = sourceData.map((item, index) => {
  const typeInfo = typeMapping[item.type4];

  // Base structure
  const transformed = {
    id: item.id,
    product_id: item.name,
    product_name: item.name,
    type_id: typeInfo.id,
    type_name: typeInfo.name,
    description: '',
    brief: item.content.trim(),
    specifications: {
      model: item.model,
      power: item['power supply']
    },
    sort_order: item.sortid,
    status: 'active',
    created_at: item.postdate.replace(' ', 'T') + 'Z',
    updated_at: item.postdate.replace(' ', 'T') + 'Z',
    // Product images are stored as WebP (converted from the original PNG/JPG).
    primary_image: `/Product/${item.pic.replace(/\.(png|jpe?g)$/i, '.webp')}`
  };

  // Handle content based on type
  if (item.type4 === 'scientific') {
    // For scientific: put content in description
    transformed.description = `<p>${item.content.trim()}</p>`;
  } else if (item.type4 === 'handy' || item.type4 === 'desktop') {
    // For handy/desktop: split content by / and create functions array
    const functions = item.content
      .split('/')
      .map(f => f.trim())
      .filter(f => f.length > 0);
    transformed.specifications.functions = functions;
  }

  return transformed;
});

// Write to products.json
fs.writeFileSync(
  path.join(__dirname, '../mockdata/products.json'),
  JSON.stringify(transformedData, null, 2),
  'utf8'
);

console.log(`Transformed ${transformedData.length} products successfully!`);
