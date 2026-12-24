# Going live (Render + Supabase, HTTPS)

## Deploy
1. Push the project to a private GitHub repository. Check that server/.env is NOT in it.
2. Render > New > Web Service > choose the repository.
3. Build command: `npm ci --include=dev --prefix web && npm run build --prefix web && npm ci --prefix server`
4. Start command: `node server/server.js`
5. Environment: DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY, NODE_ENV=production, TRUST_PROXY=1, NODE_VERSION=22
   (do not set PORT; Render sets it).
6. Deploy. The https://...onrender.com address has HTTPS already.
7. Own domain: add it under Settings > Custom Domains and follow the DNS records shown.
8. Create the login from your computer, with server/.env pointing at the same project: `npm run admin`

Data and pictures are in Supabase, so restarts and redeploys do not remove them.

## Security checklist
Done in the code:
- [x] HTTPS-only, httpOnly, SameSite=Strict admin cookie in production; sessions expire after 8 hours
- [x] bcrypt password, login limit, general API limit
- [x] Every admin route checks the login; changes need the X-Admin header
- [x] Parameterised SQL, input checks, image type and size checks
- [x] Security headers and content security policy (helmet)
- [x] Row Level Security on all tables

For you:
- [ ] Unique admin password; two-factor login on Supabase, Render and GitHub
- [ ] Secret key and database password only in .env and Render
- [ ] Set DB_CA_FILE (add the certificate as a Render secret file)
- [ ] Check login blocking from two different networks (confirms TRUST_PROXY)
- [ ] Back up the database and the products bucket regularly
- [ ] Run `npm audit` in web and server every month

## After changing a Blender model
Export the .glb, then in web: `npm run models`
