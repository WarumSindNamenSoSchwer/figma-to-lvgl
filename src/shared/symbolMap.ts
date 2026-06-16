// Maps normalized Figma component names → LVGL symbol macros.
// Library-agnostic: covers Material Icons, Material Symbols, Feather, Heroicons, and common naming.
// Resolution: strip path prefixes, lowercase, normalize separators, match against table.

export function normalizeIconName(rawName: string): string {
  // Take last segment after "/" (e.g. "Material Icons/Navigation/check" → "check")
  let name = rawName.split('/').pop() ?? rawName
  name = name.toLowerCase()
  // Strip Android-style "ic_" prefix
  name = name.replace(/^ic_/, '')
  // Strip trailing size info: "_24dp", "_24px", "_24", " 24", etc.
  name = name.replace(/_?\d+(dp|px)?$/, '')
  // Strip common style suffixes
  name = name.replace(
    /_(sharp|rounded|two_tone|outlined?|filled?|solid|regular|light|thin|duotone|bold)$/,
    ''
  )
  // Normalize hyphens/spaces → underscores
  name = name.replace(/[\s-]+/g, '_').trim()
  return name
}

// Maps normalized component name → LVGL macro.
// Multiple names can map to the same macro.
const SYMBOL_MAP: Record<string, string> = {
  // ── OK / Check ────────────────────────────────────────────────────────────
  check:                   'LV_SYMBOL_OK',
  check_circle:            'LV_SYMBOL_OK',
  check_box:               'LV_SYMBOL_OK',
  checkmark:               'LV_SYMBOL_OK',
  checkmark_circle:        'LV_SYMBOL_OK',
  done:                    'LV_SYMBOL_OK',
  tick:                    'LV_SYMBOL_OK',
  // ── CLOSE ─────────────────────────────────────────────────────────────────
  close:                   'LV_SYMBOL_CLOSE',
  cancel:                  'LV_SYMBOL_CLOSE',
  x:                       'LV_SYMBOL_CLOSE',
  x_mark:                  'LV_SYMBOL_CLOSE',
  x_circle:                'LV_SYMBOL_CLOSE',
  clear:                   'LV_SYMBOL_CLOSE',
  // ── PLUS ──────────────────────────────────────────────────────────────────
  add:                     'LV_SYMBOL_PLUS',
  plus:                    'LV_SYMBOL_PLUS',
  add_circle:              'LV_SYMBOL_PLUS',
  // ── MINUS ─────────────────────────────────────────────────────────────────
  remove:                  'LV_SYMBOL_MINUS',
  minus:                   'LV_SYMBOL_MINUS',
  subtract:                'LV_SYMBOL_MINUS',
  // ── EDIT ──────────────────────────────────────────────────────────────────
  edit:                    'LV_SYMBOL_EDIT',
  edit_2:                  'LV_SYMBOL_EDIT',
  create:                  'LV_SYMBOL_EDIT',
  pencil:                  'LV_SYMBOL_EDIT',
  pencil_square:           'LV_SYMBOL_EDIT',
  pen:                     'LV_SYMBOL_EDIT',
  border_color:            'LV_SYMBOL_EDIT',
  // ── TRASH ─────────────────────────────────────────────────────────────────
  delete:                  'LV_SYMBOL_TRASH',
  trash:                   'LV_SYMBOL_TRASH',
  trash_2:                 'LV_SYMBOL_TRASH',
  delete_forever:          'LV_SYMBOL_TRASH',
  bin:                     'LV_SYMBOL_TRASH',
  // ── COPY ──────────────────────────────────────────────────────────────────
  copy:                    'LV_SYMBOL_COPY',
  content_copy:            'LV_SYMBOL_COPY',
  document_duplicate:      'LV_SYMBOL_COPY',
  // ── CUT ───────────────────────────────────────────────────────────────────
  cut:                     'LV_SYMBOL_CUT',
  content_cut:             'LV_SYMBOL_CUT',
  scissors:                'LV_SYMBOL_CUT',
  // ── PASTE ─────────────────────────────────────────────────────────────────
  paste:                   'LV_SYMBOL_PASTE',
  content_paste:           'LV_SYMBOL_PASTE',
  clipboard:               'LV_SYMBOL_PASTE',
  // ── SAVE ──────────────────────────────────────────────────────────────────
  save:                    'LV_SYMBOL_SAVE',
  save_alt:                'LV_SYMBOL_SAVE',
  floppy_disk:             'LV_SYMBOL_SAVE',
  // ── PREV ──────────────────────────────────────────────────────────────────
  skip_previous:           'LV_SYMBOL_PREV',
  fast_rewind:             'LV_SYMBOL_PREV',
  previous:                'LV_SYMBOL_PREV',
  skip_back:               'LV_SYMBOL_PREV',
  backward:                'LV_SYMBOL_PREV',
  rewind:                  'LV_SYMBOL_PREV',
  // ── PLAY ──────────────────────────────────────────────────────────────────
  play_arrow:              'LV_SYMBOL_PLAY',
  play:                    'LV_SYMBOL_PLAY',
  play_circle:             'LV_SYMBOL_PLAY',
  // ── PAUSE ─────────────────────────────────────────────────────────────────
  pause:                   'LV_SYMBOL_PAUSE',
  pause_circle:            'LV_SYMBOL_PAUSE',
  // ── STOP ──────────────────────────────────────────────────────────────────
  stop:                    'LV_SYMBOL_STOP',
  stop_circle:             'LV_SYMBOL_STOP',
  square:                  'LV_SYMBOL_STOP',
  // ── NEXT ──────────────────────────────────────────────────────────────────
  skip_next:               'LV_SYMBOL_NEXT',
  fast_forward:            'LV_SYMBOL_NEXT',
  next:                    'LV_SYMBOL_NEXT',
  skip_forward:            'LV_SYMBOL_NEXT',
  forward:                 'LV_SYMBOL_NEXT',
  // ── EJECT ─────────────────────────────────────────────────────────────────
  eject:                   'LV_SYMBOL_EJECT',
  // ── LEFT ──────────────────────────────────────────────────────────────────
  chevron_left:            'LV_SYMBOL_LEFT',
  arrow_left:              'LV_SYMBOL_LEFT',
  keyboard_arrow_left:     'LV_SYMBOL_LEFT',
  navigate_before:         'LV_SYMBOL_LEFT',
  arrow_back:              'LV_SYMBOL_LEFT',
  arrow_back_ios:          'LV_SYMBOL_LEFT',
  // ── RIGHT ─────────────────────────────────────────────────────────────────
  chevron_right:           'LV_SYMBOL_RIGHT',
  arrow_right:             'LV_SYMBOL_RIGHT',
  keyboard_arrow_right:    'LV_SYMBOL_RIGHT',
  navigate_next:           'LV_SYMBOL_RIGHT',
  arrow_forward:           'LV_SYMBOL_RIGHT',
  arrow_forward_ios:       'LV_SYMBOL_RIGHT',
  // ── UP ────────────────────────────────────────────────────────────────────
  chevron_up:              'LV_SYMBOL_UP',
  arrow_up:                'LV_SYMBOL_UP',
  expand_less:             'LV_SYMBOL_UP',
  keyboard_arrow_up:       'LV_SYMBOL_UP',
  arrow_upward:            'LV_SYMBOL_UP',
  // ── DOWN ──────────────────────────────────────────────────────────────────
  chevron_down:            'LV_SYMBOL_DOWN',
  arrow_down:              'LV_SYMBOL_DOWN',
  expand_more:             'LV_SYMBOL_DOWN',
  keyboard_arrow_down:     'LV_SYMBOL_DOWN',
  arrow_downward:          'LV_SYMBOL_DOWN',
  // ── HOME ──────────────────────────────────────────────────────────────────
  home:                    'LV_SYMBOL_HOME',
  // ── MENU ──────────────────────────────────────────────────────────────────
  menu:                    'LV_SYMBOL_MENU',
  hamburger:               'LV_SYMBOL_MENU',
  bars_3:                  'LV_SYMBOL_MENU',
  format_align_justify:    'LV_SYMBOL_MENU',
  // ── BELL ──────────────────────────────────────────────────────────────────
  bell:                    'LV_SYMBOL_BELL',
  notifications:           'LV_SYMBOL_BELL',
  notification_bell:       'LV_SYMBOL_BELL',
  // ── WARNING ───────────────────────────────────────────────────────────────
  warning:                 'LV_SYMBOL_WARNING',
  alert:                   'LV_SYMBOL_WARNING',
  alert_triangle:          'LV_SYMBOL_WARNING',
  exclamation_triangle:    'LV_SYMBOL_WARNING',
  report_problem:          'LV_SYMBOL_WARNING',
  // ── WIFI ──────────────────────────────────────────────────────────────────
  wifi:                    'LV_SYMBOL_WIFI',
  signal_wifi:             'LV_SYMBOL_WIFI',
  // ── BLUETOOTH ─────────────────────────────────────────────────────────────
  bluetooth:               'LV_SYMBOL_BLUETOOTH',
  // ── VOLUME_MID ────────────────────────────────────────────────────────────
  volume_up:               'LV_SYMBOL_VOLUME_MID',
  volume_2:                'LV_SYMBOL_VOLUME_MID',
  volume:                  'LV_SYMBOL_VOLUME_MID',
  speaker_wave:            'LV_SYMBOL_VOLUME_MID',
  // ── VOLUME_MAX ────────────────────────────────────────────────────────────
  volume_max:              'LV_SYMBOL_VOLUME_MAX',
  // ── MUTE ──────────────────────────────────────────────────────────────────
  volume_mute:             'LV_SYMBOL_MUTE',
  volume_off:              'LV_SYMBOL_MUTE',
  volume_x:                'LV_SYMBOL_MUTE',
  mute:                    'LV_SYMBOL_MUTE',
  speaker_x_mark:          'LV_SYMBOL_MUTE',
  no_sound:                'LV_SYMBOL_MUTE',
  // ── VIDEO ─────────────────────────────────────────────────────────────────
  videocam:                'LV_SYMBOL_VIDEO',
  video_camera:            'LV_SYMBOL_VIDEO',
  video:                   'LV_SYMBOL_VIDEO',
  movie:                   'LV_SYMBOL_VIDEO',
  film:                    'LV_SYMBOL_VIDEO',
  // ── LIST ──────────────────────────────────────────────────────────────────
  list:                    'LV_SYMBOL_LIST',
  format_list_bulleted:    'LV_SYMBOL_LIST',
  list_bullet:             'LV_SYMBOL_LIST',
  view_list:               'LV_SYMBOL_LIST',
  // ── CALL ──────────────────────────────────────────────────────────────────
  call:                    'LV_SYMBOL_CALL',
  phone:                   'LV_SYMBOL_CALL',
  phone_call:              'LV_SYMBOL_CALL',
  // ── SETTINGS ──────────────────────────────────────────────────────────────
  settings:                'LV_SYMBOL_SETTINGS',
  gear:                    'LV_SYMBOL_SETTINGS',
  cog:                     'LV_SYMBOL_SETTINGS',
  cog_6_tooth:             'LV_SYMBOL_SETTINGS',
  tune:                    'LV_SYMBOL_SETTINGS',
  // ── POWER ─────────────────────────────────────────────────────────────────
  power:                   'LV_SYMBOL_POWER',
  power_settings_new:      'LV_SYMBOL_POWER',
  // ── CONNECTED ─────────────────────────────────────────────────────────────
  link:                    'LV_SYMBOL_CONNECTED',
  link_2:                  'LV_SYMBOL_CONNECTED',
  connected:               'LV_SYMBOL_CONNECTED',
  // ── DOWNLOAD ──────────────────────────────────────────────────────────────
  download:                'LV_SYMBOL_DOWNLOAD',
  file_download:           'LV_SYMBOL_DOWNLOAD',
  arrow_down_tray:         'LV_SYMBOL_DOWNLOAD',
  cloud_download:          'LV_SYMBOL_DOWNLOAD',
  // ── UPLOAD ────────────────────────────────────────────────────────────────
  upload:                  'LV_SYMBOL_UPLOAD',
  file_upload:             'LV_SYMBOL_UPLOAD',
  arrow_up_tray:           'LV_SYMBOL_UPLOAD',
  cloud_upload:            'LV_SYMBOL_UPLOAD',
  // ── KEYBOARD ──────────────────────────────────────────────────────────────
  keyboard:                'LV_SYMBOL_KEYBOARD',
  // ── FILE ──────────────────────────────────────────────────────────────────
  file:                    'LV_SYMBOL_FILE',
  insert_drive_file:       'LV_SYMBOL_FILE',
  document:                'LV_SYMBOL_FILE',
  description:             'LV_SYMBOL_FILE',
  article:                 'LV_SYMBOL_FILE',
  // ── DIRECTORY ─────────────────────────────────────────────────────────────
  folder:                  'LV_SYMBOL_DIRECTORY',
  folder_open:             'LV_SYMBOL_DIRECTORY',
  // ── IMAGE ─────────────────────────────────────────────────────────────────
  image:                   'LV_SYMBOL_IMAGE',
  photo:                   'LV_SYMBOL_IMAGE',
  photo_camera:            'LV_SYMBOL_IMAGE',
  landscape:               'LV_SYMBOL_IMAGE',
  // ── GPS ───────────────────────────────────────────────────────────────────
  gps_fixed:               'LV_SYMBOL_GPS',
  location_on:             'LV_SYMBOL_GPS',
  map_pin:                 'LV_SYMBOL_GPS',
  place:                   'LV_SYMBOL_GPS',
  my_location:             'LV_SYMBOL_GPS',
  // ── BATTERY ───────────────────────────────────────────────────────────────
  battery_full:            'LV_SYMBOL_BATTERY_FULL',
  battery_6_bar:           'LV_SYMBOL_BATTERY_FULL',
  battery_100:             'LV_SYMBOL_BATTERY_FULL',
  battery:                 'LV_SYMBOL_BATTERY_FULL',
  battery_5_bar:           'LV_SYMBOL_BATTERY_3',
  battery_4_bar:           'LV_SYMBOL_BATTERY_3',
  battery_3_bar:           'LV_SYMBOL_BATTERY_2',
  battery_2_bar:           'LV_SYMBOL_BATTERY_1',
  battery_1_bar:           'LV_SYMBOL_BATTERY_EMPTY',
  battery_0_bar:           'LV_SYMBOL_BATTERY_EMPTY',
  battery_empty:           'LV_SYMBOL_BATTERY_EMPTY',
  // ── CHARGE ────────────────────────────────────────────────────────────────
  battery_charging_full:   'LV_SYMBOL_CHARGE',
  battery_charging:        'LV_SYMBOL_CHARGE',
  flash_on:                'LV_SYMBOL_CHARGE',
  bolt:                    'LV_SYMBOL_CHARGE',
  zap:                     'LV_SYMBOL_CHARGE',
  // ── USB ───────────────────────────────────────────────────────────────────
  usb:                     'LV_SYMBOL_USB',
  // ── SD_CARD ───────────────────────────────────────────────────────────────
  sd_card:                 'LV_SYMBOL_SD_CARD',
  sd:                      'LV_SYMBOL_SD_CARD',
  // ── REFRESH ───────────────────────────────────────────────────────────────
  refresh:                 'LV_SYMBOL_REFRESH',
  arrow_path:              'LV_SYMBOL_REFRESH',
  refresh_cw:              'LV_SYMBOL_REFRESH',
  sync:                    'LV_SYMBOL_REFRESH',
  // ── LOOP ──────────────────────────────────────────────────────────────────
  loop:                    'LV_SYMBOL_LOOP',
  repeat:                  'LV_SYMBOL_LOOP',
  // ── SHUFFLE ───────────────────────────────────────────────────────────────
  shuffle:                 'LV_SYMBOL_SHUFFLE',
  // ── AUDIO ─────────────────────────────────────────────────────────────────
  headphones:              'LV_SYMBOL_AUDIO',
  headset:                 'LV_SYMBOL_AUDIO',
  earbuds:                 'LV_SYMBOL_AUDIO',
  audiotrack:              'LV_SYMBOL_AUDIO',
  music_note:              'LV_SYMBOL_AUDIO',
  // ── DRIVE ─────────────────────────────────────────────────────────────────
  storage:                 'LV_SYMBOL_DRIVE',
  drive:                   'LV_SYMBOL_DRIVE',
  hard_drive:              'LV_SYMBOL_DRIVE',
  // ── EYE_OPEN ──────────────────────────────────────────────────────────────
  visibility:              'LV_SYMBOL_EYE_OPEN',
  eye:                     'LV_SYMBOL_EYE_OPEN',
  remove_red_eye:          'LV_SYMBOL_EYE_OPEN',
  // ── EYE_CLOSE ─────────────────────────────────────────────────────────────
  visibility_off:          'LV_SYMBOL_EYE_CLOSE',
  eye_off:                 'LV_SYMBOL_EYE_CLOSE',
  eye_slash:               'LV_SYMBOL_EYE_CLOSE',
  // ── NEW_LINE ──────────────────────────────────────────────────────────────
  keyboard_return:         'LV_SYMBOL_NEW_LINE',
  enter:                   'LV_SYMBOL_NEW_LINE',
  subdirectory_arrow_left: 'LV_SYMBOL_NEW_LINE',
  corner_down_left:        'LV_SYMBOL_NEW_LINE',
  // ── BACKSPACE ─────────────────────────────────────────────────────────────
  backspace:               'LV_SYMBOL_BACKSPACE',
}

export function resolveComponentSymbol(componentName: string): string | undefined {
  return SYMBOL_MAP[normalizeIconName(componentName)]
}
