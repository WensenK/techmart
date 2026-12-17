FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends unzip \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo_mysql opcache \
    && a2enmod rewrite

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html
COPY . .

RUN composer install --no-dev --optimize-autoloader --no-interaction \
    && php artisan route:cache \
    && cp docker/apache.conf /etc/apache2/sites-available/000-default.conf \
    && echo 'Listen ${PORT}' > /etc/apache2/ports.conf \
    && chown -R www-data:www-data storage bootstrap/cache

ENV PORT=80

CMD ["sh", "docker/start.sh"]
