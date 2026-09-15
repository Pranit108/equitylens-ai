import { readFile, writeFile } from "node:fs/promises";

const NSE_EQUITY_LIST_URL =
  "https://nsearchives.nseindia.com/content/equities/EQUITY_L.csv";
const OUTPUT_FILE = new URL("../lib/nse-companies.ts", import.meta.url);

function parseCsvLine(line) {
  const values = [];
  let value = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];

    if (character === '"' && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      inQuotes = !inQuotes;
    } else if (character === "," && !inQuotes) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }

  values.push(value.trim());
  return values;
}

function createCatalogSource(companies) {
  return `export type NseCompany = {\n  symbol: string;\n  name: string;\n  isin: string;\n  exchange: "NSE";\n};\n\n// Generated from NSE's official equity-security list. Run \`npm run sync:nse-catalog\` to refresh.\nexport const NSE_COMPANIES: NseCompany[] = ${JSON.stringify(companies, null, 2)};\n\nexport function searchNseCompanies(query: string, limit = 8): NseCompany[] {\n  const normalizedQuery = query.trim().toLocaleLowerCase("en-IN");\n\n  if (normalizedQuery.length < 2) return [];\n\n  return NSE_COMPANIES.filter(({ symbol, name }) => {\n    const normalizedSymbol = symbol.toLocaleLowerCase("en-IN");\n    const normalizedName = name.toLocaleLowerCase("en-IN");\n    return (\n      normalizedSymbol.startsWith(normalizedQuery) ||\n      normalizedName.startsWith(normalizedQuery) ||\n      normalizedName.includes(normalizedQuery)\n    );\n  })\n    .sort((left, right) => {\n      const leftStartsWithSymbol = left.symbol.toLocaleLowerCase("en-IN").startsWith(normalizedQuery);\n      const rightStartsWithSymbol = right.symbol.toLocaleLowerCase("en-IN").startsWith(normalizedQuery);\n      if (leftStartsWithSymbol !== rightStartsWithSymbol) return leftStartsWithSymbol ? -1 : 1;\n      return left.name.localeCompare(right.name, "en-IN");\n    })\n    .slice(0, limit);\n}\n`;
}

const sourceFile = process.argv[2];
const csv = sourceFile
  ? await readFile(sourceFile, "utf8")
  : await fetch(NSE_EQUITY_LIST_URL).then(async (response) => {
      if (!response.ok) throw new Error(`NSE download failed with ${response.status}.`);
      return response.text();
    });

const [header, ...rows] = csv.trim().split(/\r?\n/);
const columns = parseCsvLine(header);
const symbolIndex = columns.indexOf("SYMBOL");
const nameIndex = columns.indexOf("NAME OF COMPANY");
const seriesIndex = columns.indexOf("SERIES");
const isinIndex = columns.indexOf("ISIN NUMBER");

if ([symbolIndex, nameIndex, seriesIndex, isinIndex].some((index) => index === -1)) {
  throw new Error("The NSE CSV format changed; catalog was not updated.");
}

const companies = rows
  .map(parseCsvLine)
  .map((row) => ({
    symbol: row[symbolIndex],
    name: row[nameIndex],
    isin: row[isinIndex],
    exchange: "NSE",
  }))
  .filter((company) => company.symbol && company.name && company.isin)
  .sort((left, right) => left.name.localeCompare(right.name, "en-IN"));

await writeFile(OUTPUT_FILE, createCatalogSource(companies));
console.log(`Updated local NSE catalog with ${companies.length} NSE securities.`);
