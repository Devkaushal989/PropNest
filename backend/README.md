# Backend

## Seed sample properties

From the `backend` directory, run `npm run seed:demo-properties` to add 100 active sample listings to the MongoDB database configured in `.env`. The command uses the oldest existing Property Owner account, adds only missing listings on repeat runs, and refreshes the bundled property photos for those listings. It does not delete unrelated records. Photos are locally bundled under `frontend/PropNest/public/demo-properties` and sourced from Unsplash under its [license](https://unsplash.com/license).

Run `npm run seed:demo-properties:check` first to verify the listing count and category distribution without connecting to MongoDB.

The sample properties are active and will appear in tenant discovery immediately. Admins can inspect or reject them from **Listings** in the admin dashboard.
