import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function testBucket() {
  console.log('Testing Supabase at:', process.env.SUPABASE_URL);
  const { data, error } = await supabase.storage.createBucket('unifiles-storage', {
    public: true
  });
  console.log('Create bucket result:', { data, error });

  const { data: buckets } = await supabase.storage.listBuckets();
  console.log('Current buckets:', buckets);

  const { data: usersData, error: usersError } = await supabase.from('company_users').select('*').limit(1);
  console.log('Query company_users result:', { usersData, usersError });
}

testBucket();
