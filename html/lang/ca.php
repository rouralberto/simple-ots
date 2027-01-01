<?php

declare(strict_types=1);

return [
    'lang'   => 'ca',
    'footer' => '— de codi obert, autoallotjat i xifrat d\'extrem a extrem.',
    'nav.language' => 'Idioma',

    'duration.days_hours'    => '{{D}} d {{H}} h',
    'duration.days'          => '{{D}} d',
    'duration.hours_minutes' => '{{H}} h {{M}} min',
    'duration.hours'         => '{{H}} h',
    'duration.minutes'       => '{{M}} min',

    'error.rate_limit.title'   => 'Massa sol·licituds',
    'error.rate_limit.message' => 'Has fet massa sol·licituds. Espera uns minuts abans de tornar-ho a provar.',
    'error.back'               => 'Torna a l\'inici',

    'api.method_not_allowed' => 'Mètode no permès.',
    'api.rate_limit'         => 'Massa sol·licituds. Espera uns minuts abans de tornar-ho a provar.',
    'api.secret_gone'        => 'Aquest secret ja s\'ha vist o ha caducat.',
    'api.not_authorised'     => 'No tens autorització per crear secrets.',
    'api.session_expired'    => 'La sessió ha caducat. Torna a carregar la pàgina i prova-ho de nou.',
    'api.invalid_secret'     => 'Falta el secret, o bé és massa gran o no està xifrat.',
    'api.invalid_expiry'     => 'Valor de caducitat no vàlid.',

    'secret.label' => 'Secret',

    'create.noscript'           => 'Cal JavaScript: els secrets es xifren al teu navegador abans d\'enviar-se.',
    'create.title'              => 'Comparteix un secret',
    'create.intro'              => 'Crea un enllaç que només es pot obrir una vegada. Un cop s\'hagi vist, o quan caduqui, el secret desapareixerà per sempre.',
    'create.secret_placeholder' => 'Contrasenya, clau d\'API, nota privada…',
    'create.secret_required'    => 'Escriu el secret que vols compartir.',
    'create.expiry_label'       => 'Caduca al cap de',
    'create.expiry.hour'        => '1 hora',
    'create.expiry.day'         => '1 dia',
    'create.expiry.week'        => '1 setmana',
    'create.submit'             => 'Crea un enllaç secret',
    'create.zero_knowledge'     => 'El secret es xifra al teu navegador abans d\'enviar-se. El servidor no veu mai el text original.',

    'created.title'      => 'Enllaç secret creat',
    'created.intro'      => 'Envia aquest enllaç al destinatari. Funciona <strong>una sola vegada</strong> i caduca d\'aquí a <span id="created-expiry"></span>.',
    'created.link_label' => 'Enllaç secret',
    'created.copy'       => 'Copia l\'enllaç',
    'created.key_hint'   => 'La part que hi ha després de <code>#</code> és la clau de desxifratge. No s\'envia mai al servidor; per tant, comparteix l\'enllaç sencer. No l\'obris tu, o el secret ja no es podrà tornar a obrir.',
    'created.another'    => 'Crea un altre secret',

    'not_authorised.title'   => 'No autoritzat',
    'not_authorised.message' => 'La creació de secrets està restringida en aquest servidor. Si algú ha compartit un enllaç secret amb tu, obre\'l directament.',

    'not_found.title'   => 'Secret no disponible',
    'not_found.message' => 'Aquest secret ja s\'ha vist, ha caducat o no ha existit mai. Els secrets només es poden obrir una vegada: demana al remitent que en comparteixi un de nou.',
    'not_found.create'  => 'Crea un secret',

    'reveal.title'       => 'Algú ha compartit un secret amb tu',
    'reveal.intro'       => 'Aquest secret només es pot veure <strong>una sola vegada</strong>. Tan bon punt el mostris, s\'eliminarà del servidor de manera permanent; per tant, assegura\'t que estàs a punt per copiar-lo o desar-lo.',
    'reveal.expires'     => 'Caduca d\'aquí a {{REMAINING}} si no s\'obre.',
    'reveal.key_missing' => 'Aquest enllaç és incomplet: la clau de desxifratge (la part que hi ha després de <code>#</code>) falta o està malmesa. El secret <strong>no</strong> s\'ha obert. Demana l\'enllaç sencer al remitent.',
    'reveal.button'      => 'Mostra el secret',
    'reveal.deleted'     => 'Aquest secret s\'ha eliminat del servidor. Copia\'l ara: no es tornarà a mostrar.',
    'reveal.decrypted'   => 'Desxifrat al teu navegador. El servidor no ha vist mai el text original.',
    'reveal.copy'        => 'Copia el secret',

    'js.insecure_context'        => 'El xifratge no està disponible perquè aquesta pàgina no se serveix per HTTPS. Els navegadors només ofereixen l\'API Web Crypto en orígens segurs.',
    'js.insecure_context_reveal' => 'El xifratge no està disponible perquè aquesta pàgina no se serveix per HTTPS. Els navegadors només ofereixen l\'API Web Crypto en orígens segurs. El secret no s\'ha obert.',
    'js.copied'                  => 'Copiat!',
    'js.copy_manually'           => 'Prem Ctrl+C per copiar',
    'js.encrypting'              => 'S\'està xifrant…',
    'js.decrypting'              => 'S\'està desxifrant…',
    'js.request_failed'          => 'La sol·licitud ha fallat ({{STATUS}}). Torna-ho a provar.',
    'js.generic_error'           => 'Alguna cosa ha anat malament. Torna-ho a provar.',
    'js.network_error'           => 'No s\'ha pogut connectar amb el servidor. El secret no s\'ha obert; torna-ho a provar.',
    'js.decrypt_failed'          => 'No s\'ha pogut desxifrar el secret: la clau d\'aquest enllaç no coincideix. El secret s\'ha eliminat; demana al remitent que en creï un de nou.',
];
