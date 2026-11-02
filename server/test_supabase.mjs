import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || 'https://ewikwopppdxsfzqtfhfr.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'sb_publishable_8ZocQBISHcCdjLeQtqP1uw_0eykQoID';

console.log('Connecting to Supabase at:', supabaseUrl);
const supabase = createClient(supabaseUrl, supabaseKey);

async function testConnection() {
  try {
    const { data, error } = await supabase.from('files').select('*').limit(1);
    console.log('Test query files table:', { data, error });
    
    // Check storage buckets
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();
    console.log('Storage buckets:', { buckets, bucketError });
  } catch (err) {
    console.error('Connection error:', err);
  }
}

testConnection();
