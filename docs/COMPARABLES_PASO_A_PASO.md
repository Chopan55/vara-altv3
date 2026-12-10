# Comparables de mercado: qué configurar (para hacer VOS, en Vercel)

> BORRADOR — pendiente de OK de Pancho. Nada de esto está aplicado. Todo lo marcado [inferido] no se verificó.

## Qué hace cada variable
| Variable | Qué hace | Valor sugerido |
|---|---|---|
| `MARKET_CRON_ENABLED` | Prende el barrido automático diario. Sin ella el cron responde `disabled`. | `1` |
| `CRON_SECRET` | Clave con la que Vercel firma la llamada al cron. Sin ella (o con menos de 16 caracteres) el cron rechaza todo. | texto al azar, 32+ caracteres |
| `MARKET_ZONES_JSON` | (opcional) Cambia las zonas sin tocar código. Si no existe, se usan CABA y GBA Norte. | no cargarla al principio |
| `MARKET_LIVE_ENABLED` | Prende la búsqueda en vivo de comparables para el aviso que se pega. | `1` solo cuando pruebes en staging |
| `MARKET_LIVE_DAILY_CAP` | Máximo de pedidos en vivo por día para toda la app (se guarda en la base). | `20` (es el valor por defecto) |

Ya existen en producción y no hay que tocarlas: `BRIGHTDATA_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. `VARA_BRIGHTDATA_LIVE_ENABLED` existe, pero no pude ver su valor.

## Costo estimado (los precios de Bright Data NO los pude verificar)
- Barrido semanal por defecto: 23 links de zona (12 zonas × casas y departamentos, Pilar con 1 link) repartidos en un tope de 1.000 registros → unos **1.000 registros por semana**, es decir ~143 por día en promedio [inferido de los topes del código].
- Búsqueda en vivo: 1 pedido = 2 links × 30 = **60 registros**. Con el tope de 20 pedidos al día, el máximo es **1.200 registros por día** y el máximo mensual del tope diario sería ~36.000 [cálculo con los topes del código].
- Costo en dólares = registros × precio por registro del dataset «Zonaprop» de tu plan. **Ese precio hay que mirarlo en tu panel de Bright Data** (no lo conozco).
- Recomendación: empezar con `MARKET_LIVE_DAILY_CAP=5` hasta ver el costo real de una semana.

## Paso a paso (después de mi OK)
1. Abrí vercel.com e iniciá sesión.
2. Entrá al proyecto **vara-ar** (equipo chopan55).
3. Arriba, hacé clic en **Settings**; a la izquierda, **Environment Variables**.
4. Escribí el nombre `CRON_SECRET`, pegá un texto al azar de 32 o más caracteres, marcá **Production** y apretá **Save**.
5. Repetí con `MARKET_CRON_ENABLED` y valor `1`, solo en **Production**.
6. Hacé clic en **Deployments**, en los tres puntitos del último deploy de producción y **Redeploy**. Las variables nuevas no se aplican hasta redeployar.
7. Verificación: en **Settings → Cron Jobs** tiene que aparecer `/api/v3/market/sweep/cron` activo. A las 09:00 UTC corre sola.
8. Un día después, abrí `https://itsvara.com/api/v3/market?neighborhood=Palermo&city=CABA`: tiene que traer avisos. (El primer barrido tarda: Bright Data demora más de 1 minuto y la corrida lo ingresa en la ejecución siguiente.)

## Probar la búsqueda en vivo SIN riesgo
No cargues variables de producción en Preview. Usá un Supabase de staging o probá en local (pasos de staging: pendientes, los armo en el PR de verificación).
