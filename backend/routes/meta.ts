import {NextResponse} from 'next/server';import {db} from '@backend/lib/db';
export async function GET(){const [classes,subjects]=await Promise.all([db.schoolClass.findMany({orderBy:{sortOrder:'asc'},select:{id:true,name:true}}),db.subject.findMany({where:{active:true},orderBy:{name:'asc'},select:{id:true,name:true}})]);return NextResponse.json({classes,subjects});}
