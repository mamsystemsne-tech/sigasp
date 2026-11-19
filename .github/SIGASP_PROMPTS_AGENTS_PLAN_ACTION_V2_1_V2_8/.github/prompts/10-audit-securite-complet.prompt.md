# Prompt — Audit sécurité transversal

Effectue une revue défensive du dépôt SIGASP : authentification, sessions, MFA, récupération, API keys, RBAC, RLS, tenant context, SQL paramétré, validation, upload, secrets, logs, rate limiting, dépendances, Docker, CI, sauvegardes et exposition réseau. Pour chaque constat : ID, sévérité, preuve fichier/ligne, précondition, impact, exploitabilité, remédiation, test de non-régression. Ne divulgue aucune valeur de secret. Priorise les risques inter-tenant et élévation de privilèges. Ne réalise aucun test destructif ni scan externe sans autorisation.
