// Static bundled image map so every SKU renders crisp studio photography instantaneously
export const PRODUCT_IMAGES = {
  'purifier_ro_wall.jpg': require('../../assets/products/purifier_ro_wall.jpg'),
  'purifier_undersink.jpg': require('../../assets/products/purifier_undersink.jpg'),
  'dispenser_floor.jpg': require('../../assets/products/dispenser_floor.jpg'),
  'dispenser_tabletop.jpg': require('../../assets/products/dispenser_tabletop.jpg'),
  'pump_booster.jpg': require('../../assets/products/pump_booster.jpg'),
  'pump_commercial.jpg': require('../../assets/products/pump_commercial.jpg'),
  'filter_sediment_carbon.jpg': require('../../assets/products/filter_sediment_carbon.jpg'),
  'filter_ro_membrane.jpg': require('../../assets/products/filter_ro_membrane.jpg'),
  'filter_alkaline_mineral.jpg': require('../../assets/products/filter_alkaline_mineral.jpg'),
  'filter_uv_chamber.jpg': require('../../assets/products/filter_uv_chamber.jpg'),
  'spare_valve_faucet.jpg': require('../../assets/products/spare_valve_faucet.jpg'),
  'spare_tank_smps_tds.jpg': require('../../assets/products/spare_tank_smps_tds.jpg'),
};

export function getProductImageSource(imageName) {
  if (!imageName) return PRODUCT_IMAGES['purifier_ro_wall.jpg'];
  if (imageName.startsWith('http://') || imageName.startsWith('https://')) {
    return { uri: imageName };
  }
  const normalized = imageName.replace(/\.png$/i, '.jpg');
  return PRODUCT_IMAGES[normalized] || PRODUCT_IMAGES['purifier_ro_wall.jpg'];
}
