Flush (clear) all data from the Node backend database
=====================================================

Option 1 — Run the script (recommended)
---------------------------------------
From the project root folder:

  node scripts/flush-device-tokens.js

This truncates the device_tokens table and resets the ID sequence.
Uses the same .env (NODE_DB_* or DATABASE_URL) as the main app.


Option 2 — Run SQL yourself
----------------------------
Connect to your PostgreSQL database (psql, pgAdmin, DBeaver, etc.)
and run:

  TRUNCATE TABLE device_tokens RESTART IDENTITY;

To only delete rows but keep the table (same effect as script):

  DELETE FROM device_tokens;

(RESTART IDENTITY resets the id counter so the next insert gets id=1.)
