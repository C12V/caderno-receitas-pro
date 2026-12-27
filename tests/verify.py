import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REQUIRED_FILES = [
    "index.html",
    "vercel.json",
    "css/receitas.css",
    "js/fractions.js",
    "js/timers.js",
    "js/presets.js",
    "js/app.js",
    "README.md",
    "LICENSE",
    ".gitignore",
]

FORBIDDEN_PATTERNS = [
    (r"<script(?![^>]*\bsrc=)[^>]*>", "script inline encontrado"),
    (r"\bon[a-z]+\s*=", "handler inline on*= encontrado"),
    (r"http://", "URL http:// externa encontrada"),
    (r"\beval\s*\(", "uso de eval()"),
    (r"new\s+Function\s*\(", "uso de new Function()"),
    (r"document\.write\s*\(", "uso de document.write()"),
    (r"javascript:", "esquema javascript: encontrado"),
    (r"\.innerHTML\b", "uso de innerHTML"),
    (r"\.outerHTML\b", "uso de outerHTML"),
    (r"\.insertAdjacentHTML\b", "uso de insertAdjacentHTML"),
]

checks = []


def check(name, condition, detail=""):
    checks.append((name, bool(condition), detail))
    status = "OK" if condition else "FAIL"
    print(f"[{status}] {name}" + (f" - {detail}" if detail and not condition else ""))


def read_text(rel_path):
    with open(os.path.join(ROOT, rel_path), "r", encoding="utf-8") as fh:
        return fh.read()


def main():
    missing = [p for p in REQUIRED_FILES if not os.path.isfile(os.path.join(ROOT, p))]
    check("arquivos obrigatorios presentes", not missing, f"faltando: {missing}")

    vercel_data = json.loads(read_text("vercel.json"))
    headers = vercel_data["headers"][0]["headers"]
    header_keys = {h["key"] for h in headers}
    expected_keys = {
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "Cross-Origin-Resource-Policy",
    }
    check("vercel.json contem todos os headers de seguranca", expected_keys.issubset(header_keys))

    csp = next(h["value"] for h in headers if h["key"] == "Content-Security-Policy")
    check("CSP bloqueia script inline", "script-src 'self'" in csp and "unsafe-inline" not in csp)

    html = read_text("index.html")
    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    local_refs_ok = all(os.path.isfile(os.path.join(ROOT, r)) for r in refs)
    check("referencias locais no index.html existem", local_refs_ok, str(refs))

    source_files = ["index.html", "css/receitas.css", "js/fractions.js", "js/timers.js", "js/presets.js", "js/app.js"]
    all_source = {p: read_text(p) for p in source_files}
    for pattern, label in FORBIDDEN_PATTERNS:
        targets = {"index.html": all_source["index.html"]} if "on*=" in label else all_source
        hits = [p for p, content in targets.items() if re.search(pattern, content, re.IGNORECASE)]
        check(f"seguranca: {label}", not hits, str(hits))

    presets = all_source["js/presets.js"]
    recipe_count = len(re.findall(r'\bid:\s*"', presets))
    check("8 receitas brasileiras de exemplo presentes", recipe_count == 8, f"encontradas: {recipe_count}")

    fractions = all_source["js/fractions.js"]
    check("fracoes culinarias 1/2 e 3/4 presentes", '"1/2"' in fractions and '"3/4"' in fractions and '"1/3"' in fractions)

    timers = all_source["js/timers.js"]
    check("timers usam Web Audio API", "AudioContext" in timers and "createOscillator" in timers)

    app_js = all_source["js/app.js"]
    check("importacao JSON valida tamanho e schema", "MAX_IMPORT_BYTES" in app_js and "isValidRecipe" in app_js)

    readme = read_text("README.md")
    check("README documenta vercel.json", "vercel.json" in readme and "Vercel" in readme)

    failed = [c for c in checks if not c[1]]
    print(f"\nTotal: {len(checks) - len(failed)}/{len(checks)} verificacoes aprovadas.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
