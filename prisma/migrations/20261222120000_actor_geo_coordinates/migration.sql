-- Public trace map: optional WGS84 coordinates for actors (farm, co-packer, etc.)
ALTER TABLE "actors" ADD COLUMN "latitude" DOUBLE PRECISION;
ALTER TABLE "actors" ADD COLUMN "longitude" DOUBLE PRECISION;