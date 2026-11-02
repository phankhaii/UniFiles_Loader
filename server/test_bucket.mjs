import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function testBucket() {
  const { data, error } = await supabase.storage.createBucket('unifiles-storage', {
    public: true
  });
  console.log('Create bucket result:', { data, error });
}

testBucket();
