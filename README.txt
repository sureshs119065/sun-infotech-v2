Sun-infotech - Prompt 1: Blender exterior

Contents
  blender/exterior.py                 scene script
  web/public/models/exterior.glb      already exported (Blender 5.0.1)

Rebuild (from the Sun-infotech folder)
  blender --background --python blender/exterior.py
  Or open the saved script in Blender's Text Editor and press Run.
  It clears the open file, so do not run it on work you want to keep.

Test
  1. Blender: File > New > General, delete everything, then File > Import > glTF 2.0 > exterior.glb
  2. Check the sign, windows, doors, and the empties CAM_street and CAM_door.
  3. Select Door_L, press G then X: it should slide cleanly sideways.

Notes for Prompt 4
  Doors: Door_L.position.x -= 1.1 ; Door_R.position.x += 1.1
  Blender (x, y, z) becomes Three.js (x, z, -y).
  Glow needs bloom in Three.js. Light strength may need tuning there.

Prompt 2: shop floor
  blender/interior.py  ->  web/public/models/interior.glb (11,776 triangles)
  Run:  blender --background --python blender/interior.py
  It rebuilds only the SunInfotech_Interior scene.
  Covers y = 0 to 12. The repair room (y = 12 to 16) comes in Prompt 3.
  HS_ meshes are invisible click boxes (wireframe in Blender).
  Static parts are merged by material to reduce draw calls.
  Test: import interior.glb into an empty file; check the 6 HS_ and 4 CAM_ names.

Prompt 3: repair room
  blender/repair.py  ->  web/public/models/repair.glb
  Run:  blender --background --python blender/repair.py
  Rebuilds only the SunInfotech_Repair scene. Covers y = 12 to 16.
  Test: import repair.glb into an empty file; check HS_repair and CAM_repair.
  Prompt 4: CAM_repair is the last stop, so aim it at HS_repair.

Prompt 4: 3D walkthrough (web/)
  cd web
  npm install
  npm run dev              then open the address it prints
  npm run dev -- --host    to test from a phone on the same Wi-Fi
  Add ?quality=low or ?quality=high to the address to force a quality level.
  Tapping a display fires a "category" event (detail = HS_ name) for Prompt 6.

Prompt 5: products and database (server/)
  cd server
  npm install
  npm run seed     adds 24 sample products (safe to run again)
  npm start        http://localhost:3000/api/products
  Filters: ?category=phones  ?q=mech  ?minPrice=1000  ?maxPrice=20000
           ?sort=price_asc|price_desc|name  ?page=2&limit=12
  Optional: copy .env.example to .env to change the port or database file.

Prompt 6: shop, cart, repairs
  Terminal 1:  cd server  ->  npm install, npm run seed, npm start
  Terminal 2:  cd web     ->  npm install, npm run dev
  web/vite.config.js sends /api to port 3000.
  Catalogue button = normal 2D shop (works even if 3D fails).
  Repair bookings are saved in the "repairs" table (POST /api/repairs).

Prompt A: showcase and WhatsApp booking (replaces the cart, ordering and repair form of Prompt 6)
  1. Put your number in web/config.js.
  2. Reset the old database once: stop the server, then rename server/data to server/data-old.
     (This also sets aside any test repair bookings saved earlier.)
  3. In server:  npm run seed, npm start.  In web:  npm run dev.
  If you unzipped over an older copy, delete server/routes/repairs.js.

Prompt B: shop details
  Fill in SHOP and WHATSAPP_NUMBER in web/config.js.
  Blender: repair.py now adds a "Mobile & Desktop Service" sign above the repair room.

Prompt C: owner admin page
  In server:  npm install, npm run admin (create or reset the login), npm start
  In web:     npm run dev, then open the printed address + /admin.html
  Images are saved in server/data/uploads. Back up the whole server/data folder.

Supabase (replaces SQLite and local uploads)
  1. Create a Supabase project. In Storage, create a PUBLIC bucket named products.
  2. Copy server/.env.example to server/.env and fill it in.
  3. In server:  npm install, npm run seed (samples, optional), npm run admin, npm start
  Old data in server/data is not copied across.
