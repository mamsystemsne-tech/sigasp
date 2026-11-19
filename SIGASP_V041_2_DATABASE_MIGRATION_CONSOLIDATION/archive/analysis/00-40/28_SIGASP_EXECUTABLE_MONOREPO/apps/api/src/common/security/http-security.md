# HTTP Security

En production :
- CORS par liste blanche
- HTTPS obligatoire
- HSTS
- X-Content-Type-Options
- X-Frame-Options
- Referrer-Policy
- CSP adaptée au frontend

Le rate limiting mémoire est un socle de développement.
En production multi-instance, utiliser Redis ou un service partagé.
