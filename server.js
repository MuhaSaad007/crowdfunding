const http = require('http');
const fs = require('fs');
const path = require('path');

// ملف حفظ البيانات
const DB_FILE = path.join(__dirname, 'database.json');

// تحميل البيانات من الملف
function loadDatabase() {
    try {
        if (fs.existsSync(DB_FILE)) {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            const parsed = JSON.parse(data);
            console.log('✅ Database loaded from file');
            return {
                users: parsed.users || [],
                campaigns: parsed.campaigns || [],
                pledges: parsed.pledges || [],
                nextId: parsed.nextId || { users: 1, campaigns: 1, pledges: 1 }
            };
        }
    } catch (error) {
        console.error('❌ Error loading database:', error);
    }
    
    // البيانات الافتراضية إذا لم يوجد ملف
    return {
        users: [
            {
                id: 1,
                name: "Admin User",
                email: "admin@site.com",
                password: "admin123",
                role: "admin",
                isActive: true,
                createdAt: "2025-09-01T00:00:00.000Z"
            },
            {
                id: 2,
                name: "Jane Doe",
                email: "jane@example.com",
                password: "123456",
                role: "user",
                isActive: true,
                createdAt: "2025-09-02T00:00:00.000Z"
            }
        ],
        campaigns: [
            {
                id: 1,
                title: "Smart Water Bottle Revolution",
                description: "A revolutionary smart water bottle that tracks your hydration levels...",
                goal: 50000,
                deadline: "2025-12-31",
                category: "technology",
                image: "",
                rewards: [
                    {
                        id: 1,
                        title: "Early Bird Special",
                        amount: 25,
                        description: "Get the smart bottle at early bird price"
                    }
                ],
                creatorId: 2,
                isApproved: true,
                createdAt: "2025-09-01T00:00:00.000Z"
            }
        ],
        pledges: [],
        nextId: { users: 3, campaigns: 2, pledges: 1 }
    };
}

// حفظ البيانات في الملف
function saveDatabase() {
    try {
        const dataToSave = {
            users: db.users,
            campaigns: db.campaigns,
            pledges: db.pledges,
            nextId: nextId
        };
        fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave, null, 2));
        console.log('💾 Database saved to file');
    } catch (error) {
        console.error('❌ Error saving database:', error);
    }
}

// تحميل البيانات عند بدء التشغيل
const initialData = loadDatabase();
let db = {
    users: initialData.users,
    campaigns: initialData.campaigns,
    pledges: initialData.pledges
};

let nextId = initialData.nextId;

const server = http.createServer((req, res) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    const url = new URL(req.url, `http://${req.headers.host}`);
    const pathname = url.pathname;
    const query = url.searchParams;

    try {
        if (req.method === 'GET') {
            if (pathname === '/users') {
                let users = [...db.users];
                
                if (query.get('email')) {
                    users = users.filter(u => u.email === query.get('email'));
                }
                if (query.get('password')) {
                    users = users.filter(u => u.password === query.get('password'));
                }
                
                res.writeHead(200);
                res.end(JSON.stringify(users));
                return;
            }

            if (pathname === '/campaigns') {
                let campaigns = [...db.campaigns];
                
                if (query.get('isApproved') === 'true') {
                    campaigns = campaigns.filter(c => c.isApproved === true);
                }
                
                res.writeHead(200);
                res.end(JSON.stringify(campaigns));
                return;
            }

            if (pathname === '/pledges') {
                res.writeHead(200);
                res.end(JSON.stringify(db.pledges));
                return;
            }

            if (pathname === '/') {
                res.writeHead(200);
                res.end(JSON.stringify({
                    message: "CrowdFund API Server Running!",
                    database: DB_FILE,
                    stats: {
                        users: db.users.length,
                        campaigns: db.campaigns.length,
                        pledges: db.pledges.length
                    }
                }));
                return;
            }
        }

        if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });

            req.on('end', () => {
                try {
                    const data = JSON.parse(body);

                    if (pathname === '/users') {
                        const existingUser = db.users.find(u => u.email === data.email);
                        if (existingUser) {
                            res.writeHead(400);
                            res.end(JSON.stringify({ error: 'Email already exists' }));
                            return;
                        }

                        const newUser = {
                            id: nextId.users++,
                            ...data,
                            isActive: data.isActive !== false,
                            createdAt: new Date().toISOString()
                        };
                        db.users.push(newUser);
                        
                        // حفظ البيانات بعد الإضافة
                        saveDatabase();
                        
                        console.log('New user created:', newUser.name);
                        res.writeHead(201);
                        res.end(JSON.stringify(newUser));
                        return;
                    }

                    if (pathname === '/campaigns') {
                        const newCampaign = {
                            id: nextId.campaigns++,
                            ...data,
                            isApproved: false,
                            createdAt: new Date().toISOString()
                        };
                        db.campaigns.push(newCampaign);
                        
                        // حفظ البيانات بعد الإضافة
                        saveDatabase();
                        
                        console.log('New campaign created:', newCampaign.title);
                        res.writeHead(201);
                        res.end(JSON.stringify(newCampaign));
                        return;
                    }

                    if (pathname === '/pledges') {
                        const newPledge = {
                            id: nextId.pledges++,
                            ...data,
                            createdAt: new Date().toISOString()
                        };
                        db.pledges.push(newPledge);
                        
                        // حفظ البيانات بعد الإضافة
                        saveDatabase();
                        
                        console.log('New pledge created: $' + newPledge.amount);
                        res.writeHead(201);
                        res.end(JSON.stringify(newPledge));
                        return;
                    }
                } catch (error) {
                    console.error('JSON Parse Error:', error);
                    res.writeHead(400);
                    res.end(JSON.stringify({ error: 'Invalid JSON data' }));
                }
            });
            return;
        }

        if (req.method === 'PATCH') {
            const parts = pathname.split('/');
            if (parts.length === 3) {
                const resource = parts[1];
                const id = parseInt(parts[2]);

                let body = '';
                req.on('data', chunk => {
                    body += chunk.toString();
                });

                req.on('end', () => {
                    try {
                        const updates = JSON.parse(body);
                        
                        if (resource === 'users') {
                            const userIndex = db.users.findIndex(u => u.id === id);
                            if (userIndex !== -1) {
                                db.users[userIndex] = { ...db.users[userIndex], ...updates };
                                
                                // حفظ البيانات بعد التحديث
                                saveDatabase();
                                
                                console.log('User updated:', db.users[userIndex].name);
                                res.writeHead(200);
                                res.end(JSON.stringify(db.users[userIndex]));
                                return;
                            }
                        }

                        if (resource === 'campaigns') {
                            const campaignIndex = db.campaigns.findIndex(c => c.id === id);
                            if (campaignIndex !== -1) {
                                db.campaigns[campaignIndex] = { ...db.campaigns[campaignIndex], ...updates };
                                
                                // حفظ البيانات بعد التحديث
                                saveDatabase();
                                
                                console.log('Campaign updated:', db.campaigns[campaignIndex].title);
                                res.writeHead(200);
                                res.end(JSON.stringify(db.campaigns[campaignIndex]));
                                return;
                            }
                        }

                        res.writeHead(404);
                        res.end(JSON.stringify({ error: 'Resource not found' }));
                    } catch (error) {
                        console.error('Update Error:', error);
                        res.writeHead(400);
                        res.end(JSON.stringify({ error: 'Invalid JSON data' }));
                    }
                });
                return;
            }
        }

        if (req.method === 'DELETE') {
            const parts = pathname.split('/');
            if (parts.length === 3) {
                const resource = parts[1];
                const id = parseInt(parts[2]);

                if (resource === 'campaigns') {
                    const campaignIndex = db.campaigns.findIndex(c => c.id === id);
                    if (campaignIndex !== -1) {
                        const deletedCampaign = db.campaigns[campaignIndex];
                        db.campaigns.splice(campaignIndex, 1);
                        
                        // حذف التبرعات المرتبطة
                        db.pledges = db.pledges.filter(p => p.campaignId !== id);
                        
                        // حفظ البيانات بعد الحذف
                        saveDatabase();
                        
                        console.log('Campaign deleted:', deletedCampaign.title);
                        res.writeHead(200);
                        res.end(JSON.stringify({ message: 'Campaign deleted successfully' }));
                        return;
                    }
                }

                if (resource === 'users') {
                    const userIndex = db.users.findIndex(u => u.id === id);
                    if (userIndex !== -1) {
                        const deletedUser = db.users[userIndex];
                        db.users.splice(userIndex, 1);
                        
                        // حفظ البيانات بعد الحذف
                        saveDatabase();
                        
                        console.log('User deleted:', deletedUser.name);
                        res.writeHead(200);
                        res.end(JSON.stringify({ message: 'User deleted successfully' }));
                        return;
                    }
                }

                res.writeHead(404);
                res.end(JSON.stringify({ error: 'Resource not found' }));
                return;
            }
        }

        res.writeHead(404);
        res.end(JSON.stringify({ 
            error: 'Endpoint not found',
            available: ['/users', '/campaigns', '/pledges']
        }));

    } catch (error) {
        console.error('Server error:', error);
        res.writeHead(500);
        res.end(JSON.stringify({ error: 'Internal server error' }));
    }
});

const PORT = 3000;
server.listen(PORT, () => {
    console.clear();
    console.log('🚀 CrowdFund API Server Started Successfully!');
    console.log('');
    console.log('📍 Server Address:');
    console.log(`   Local:   http://localhost:${PORT}`);
    console.log('');
    console.log('💾 Database:');
    console.log(`   File:    ${DB_FILE}`);
    console.log(`   Users:   ${db.users.length} records`);
    console.log(`   Campaigns: ${db.campaigns.length} records`);
    console.log(`   Pledges: ${db.pledges.length} records`);
    console.log('');
    console.log('✅ Server is ready! Data will persist between restarts.');
    console.log('');
});

// حفظ البيانات عند إغلاق الخادم
process.on('SIGINT', () => {
    console.log('\n💾 Saving database before shutdown...');
    saveDatabase();
    console.log('✅ Database saved. Goodbye!');
    process.exit(0);
});

// حفظ البيانات كل 5 دقائق (اختياري)
setInterval(() => {
    saveDatabase();
    console.log('🔄 Auto-save completed');
}, 5 * 60 * 1000); // كل 5 دقائق
