import fs from 'node:fs';
import mysql from 'mysql2/promise';
import {cfg} from './config.js';
import {syncAdminRoles} from './admin-roles.js';

const c=await mysql.createConnection({...cfg.db,multipleStatements:true,charset:'utf8mb4'});
try{
  await c.query(fs.readFileSync(new URL('../sql/schema.sql',import.meta.url),'utf8'));
  await c.query("ALTER TABLE admin_users MODIFY role VARCHAR(40) NOT NULL DEFAULT 'manager'");
  await c.query("ALTER TABLE orders MODIFY order_status ENUM('placed','confirmed','processing','packed','shipped','delivered','cancelled','returned') NOT NULL DEFAULT 'placed'");
  if(!(await c.query("SHOW COLUMNS FROM categories LIKE 'image_url'"))[0].length)await c.query('ALTER TABLE categories ADD COLUMN image_url VARCHAR(255) NULL AFTER slug');
  if(!(await c.query("SHOW COLUMNS FROM orders LIKE 'guest_id'"))[0].length)await c.query('ALTER TABLE orders ADD COLUMN guest_id BINARY(32) NULL AFTER user_id');
  await c.query('ALTER TABLE orders MODIFY user_id BIGINT UNSIGNED NULL');
  for(const [name,sql] of Object.entries({payment_transaction_id:'VARCHAR(120) NULL AFTER payment_status',shipping_courier:'VARCHAR(100) NULL AFTER order_status',delivery_zone:'VARCHAR(100) NULL AFTER tracking'}))
    if(!(await c.query(`SHOW COLUMNS FROM orders LIKE '${name}'`))[0].length)await c.query(`ALTER TABLE orders ADD COLUMN ${name} ${sql}`);
  if(!(await c.query("SHOW INDEX FROM orders WHERE Key_name='guest_id_idem_key'"))[0].length)await c.query('ALTER TABLE orders ADD UNIQUE KEY guest_id_idem_key(guest_id,idem_key)');
  for(const [name,sql] of Object.entries({
    image_url:'VARCHAR(255) NULL AFTER art_color',
    gallery:'JSON NULL AFTER image_url',
    rating:'DECIMAL(2,1) NULL AFTER gallery',
    reviews_count:'INT UNSIGNED NOT NULL DEFAULT 0 AFTER rating',
    image_source:'VARCHAR(120) NULL AFTER reviews_count',
  }))if(!(await c.query(`SHOW COLUMNS FROM products LIKE '${name}'`))[0].length)
    await c.query(`ALTER TABLE products ADD COLUMN ${name} ${sql}`);
  if(!(await c.query("SHOW COLUMNS FROM order_items LIKE 'image_url_snapshot'"))[0].length){
    await c.query('ALTER TABLE order_items ADD COLUMN image_url_snapshot VARCHAR(255) NULL AFTER sku_snapshot');
    await c.query('UPDATE order_items i JOIN products p ON p.id=i.product_id SET i.image_url_snapshot=p.image_url WHERE i.image_url_snapshot IS NULL');
  }
  const [dressProducts]=await c.execute("SELECT id,product_code FROM products WHERE product_code LIKE 'DRESS-%'");
  for(const p of dressProducts)for(const size of ['XS','S','M','L','XL'])await c.execute('INSERT IGNORE INTO product_variants(product_id,size_label,sku,stock_quantity) VALUES(?,?,?,0)',[p.id,size,`${p.product_code}-${size}`]);
  await c.query("INSERT INTO order_status_history(order_id,old_status,new_status,note) SELECT o.id,NULL,o.order_status,'Existing order status before history tracking' FROM orders o WHERE NOT EXISTS(SELECT 1 FROM order_status_history h WHERE h.order_id=o.id)");
  await syncAdminRoles(c);
  console.log('Database schema is up to date.');
}finally{await c.end();}
