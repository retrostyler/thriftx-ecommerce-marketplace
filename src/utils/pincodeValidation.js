// List of allowed pincodes for service
// Currently restricted to Mumbai area as per startup requirements
export const ALLOWED_PINCODES = [

  // --- South & Central Mumbai ---
  "400001","400002","400003","400004","400005","400006","400007","400008","400009","400010",
  "400011","400012","400013","400014","400015","400016","400017","400018","400019","400020",
  "400021","400022","400023","400024","400025","400026","400027","400028","400029","400030",
  "400031","400032","400033","400034","400035","400036","400037","400038","400039","400040",

  // --- Western Suburbs (Andheri → Borivali) ---
  "400041","400042","400043","400044","400045","400046","400047","400048","400049","400050",
  "400051","400052","400053","400054","400055","400056","400057","400058","400059","400060",
  "400061","400062","400063","400064","400065","400066","400067","400068","400069",

  // --- Eastern Suburbs ---
  "400070","400071","400072","400073","400074","400075","400076","400077","400078","400079",
  "400080","400081","400082","400083","400084","400085","400086","400087","400088","400089",
  "400090","400091","400092","400093","400094","400095","400096","400097","400098","400099",
  "400101","400102","400103","400104",

  // --- Thane Region ---
  "400601","400602","400603","400604","400605","400606","400607","400608","400609","400610",
  "400611","400612","400613","400614","400615","400616",

  // --- Navi Mumbai ---
  "400701","400702","400703","400704","400705","400706","400707","400708","400709","400710",

  // --- Mira-Bhayandar ---
  "401101","401104","401105","401106","401107",

  // --- Vasai-Virar to Andheri Stretch
  "401303","401305",         // Virar
  "401203","401209",         // Nallasopara
  "401201","401202","401208","401209", // Vasai / Naigaon
  "400091","400092","400066","400068","400067","400101","400064","400097","400062","400063","400058","400069",

  // --- KDMC (Kalyan-Dombivli-Ulhasnagar) ---
  "421202","421201","421203",     // Dombivli
  "421301","421306",              // Kalyan
  "421001","421002","421003","421004","421005", // Ulhasnagar

  // --- Ambernath / Badlapur / Bhiwandi / Titwala / Shahapur ---
  "421501","421505",              // Ambernath
  "421503",                       // Badlapur
  "421302","421305","421308",     // Bhiwandi
  "421605",                       // Titwala
  "421601",                       // Shahapur

  // --- Panvel & Raigad ---
  "410206","410208","410210","410218","410221"
];


/**
 * Validates a pincode
 * @param {string} pincode - The pincode to validate
 * @returns {object} - { isValid: boolean, message: string }
 */
export const validatePincode = (pincode) => {
  if (!pincode) {
    return { isValid: false, message: "Pincode is required" };
  }

  // Check if it's a 6-digit number
  const pincodeRegex = /^[0-9]{6}$/;
  if (!pincodeRegex.test(pincode)) {
    return { isValid: false, message: "Please enter a valid 6-digit pincode" };
  }

  // Check if it's in the allowed list
  if (!ALLOWED_PINCODES.includes(pincode)) {
    return { 
      isValid: false, 
      message: "We are still expanding our coverage to this location. We hope to serve you soon!" 
    };
  }

  return { isValid: true, message: "" };
};