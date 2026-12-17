#!/bin/sh
set -e

php artisan config:cache
php artisan route:cache
php artisan migrate --force
php artisan app:seed-once

# File cache di atas dibuat oleh root, sedangkan Apache berjalan sebagai www-data
chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
