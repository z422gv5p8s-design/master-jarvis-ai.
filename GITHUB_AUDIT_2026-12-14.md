# GitHub Repository Audit — 2026-12-14

## Scope and safety
- Repository: `z422gv5p8s-design/master-jarvis-ai.`
- Reviewed branch: `main`
- Working branch: `development/full-brain-9.0`
- This report records a read-only review plus repository hygiene files added only to the working branch.
- No production Cloudflare Worker was changed or deployed.
- No existing source files were moved or deleted.

## Verified repository facts
- Default branch: `main`
- Repository visibility: public
- GitHub connector reports admin, maintain, pull and push permissions.
- The GitHub App installation is active for account `z422gv5p8s-design`.
- Branch `development/full-brain-9.0` exists alongside `main`.
- The repository currently has no `.gitignore` at its root.
- No GitHub rulesets were returned for this repository.
- Reading classic branch protection for `main` was denied by the connector (HTTP 403); protection status is therefore unverified.
- No `.github/workflows` directory was found at the repository root during this review.

## Build and test configuration issues to resolve before any deployment
1. `wrangler.jsonc` declares Worker name `master-jarvis-ai-multi`, while the known production Worker is `endproduk-jarvis`. Do not deploy from this config until the intended target is explicitly reconciled.
2. `wrangler.jsonc` points static assets at `./public`; the repository root contains `app.js`, and the expected `public/app.js` path was not found in the root inventory.
3. `package.json` runs `node --check public/app.js`, which references the missing path above.
4. `worker.test.js` imports `../worker.js`, although both files are in the repository root. This relative path needs correction and test execution.
5. The existing test suite has not been executed in this review environment. Static inspection is not a passing test result.

## Security observations
- A limited GitHub code search for common private-key and token prefixes returned no matches in this repository's default branch. This is not a complete secret scan and does not prove that the repository contains no credentials.
- Runtime credentials must remain in Cloudflare secrets or protected environment configuration, never in committed source files.
- The new ignore rules exclude local environment files, Wrangler state, dependency folders, logs and build/test output while keeping `.env.example`.

## Recommended next steps
1. Confirm the canonical relationship between this repository and the production Worker.
2. Correct the asset directory and package scripts on this working branch.
3. Correct the test import and run the complete test suite in a Node environment.
4. Add a CI workflow only after the current test suite is made reliable.
5. Configure branch protection through GitHub settings/API once the required administration endpoint is available.
6. Reconcile the Cloudflare deployment target and secrets without deploying.

## Other account repositories
The account inventory returned five repositories: `master-jarvis-ai.`, `J.A.R.V.I.S.-AI-Projekt`, `ECC`, `freellmapi`, and `wacrm`. They were not mass-renamed, moved, archived or deleted. Their ownership and purpose should be confirmed before reorganizing their contents.


## Nachtrag: Bereinigung und Cloudflare-Abgleich (14.12.2026)

- Sicherungszweig `backup/full-brain-9.0-pre-cleanup-2026-12-14` vor der Bereinigung erstellt.
- Neun bytegenau identische Dateikopien auf dem Entwicklungszweig entfernt; abweichende OpenJarvis-Dateien erhalten.
- `public/` angelegt und sechs für die bestehende PWA benötigte Dateien unverändert aus dem Root kopiert. Alle sechs Quell-/Kopie-Blobs stimmen überein.
- `worker.test.js` auf den unveränderten Inhalt von `main` zurückgesetzt. Keine neuen Tests hinzugefügt und keine Tests ausgeführt.
- README um den Hinweis ergänzt, dass GitHub-Quellstand 8.7.0 und Cloudflare-Produktion Version 99 nicht identisch sind.
- Version 107 bleibt Kandidat und ist wegen der abweichenden Durable-Object-Export-Metadaten nicht freigegeben.
- Keine Änderung an `main`, keine Cloudflare-Produktionsänderung und kein Deployment.
- Vollständige Details: `docs/architecture/FULL_BRAIN_9.0.md` und `docs/architecture/GITHUB_REPOSITORY_MAP.md`.
