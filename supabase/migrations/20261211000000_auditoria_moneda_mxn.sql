-- México: permitir pesos mexicanos. Va en archivo propio porque un valor nuevo de enum
-- no se puede usar en la misma transacción que lo crea.
alter type currency_code add value if not exists 'MXN';
