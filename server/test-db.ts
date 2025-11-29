import dotenv from 'dotenv';
import { testConnections, disconnectDatabases } from './config/db';
import { ChatMessage, ActivityLog, Notification } from './models';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function testDatabases() {
  console.log('🧪 Testing Database Connections...\n');

  try {
    // Test connections
    const connected = await testConnections();

    if (!connected) {
      throw new Error('Failed to connect to databases');
    }

    console.log('\n✅ Both databases connected successfully!\n');

    // Test MongoDB write
    console.log('📝 Testing MongoDB write...');
    const testMessage = await ChatMessage.create({
      channelId: 'test-channel',
      channelType: 'workspace',
      userId: 'test-user',
      userName: 'Test User',
      userAvatar: '',
      content: 'Hello from Nexus!',
      mentions: [],
      attachments: [],
      reactions: [],
      isEdited: false,
      isDeleted: false,
    });
    console.log('✅ MongoDB write successful! Message ID:', testMessage._id);

    // Test MongoDB read
    console.log('\n📖 Testing MongoDB read...');
    const messages = await ChatMessage.find({ channelId: 'test-channel' });
    console.log('✅ MongoDB read successful! Found', messages.length, 'message(s)');

    // Cleanup test data
    console.log('\n🧹 Cleaning up test data...');
    await ChatMessage.deleteMany({ channelId: 'test-channel' });
    console.log('✅ Cleanup complete!');

    console.log('\n🎉 All database tests passed!\n');
  } catch (error) {
    console.error('\n❌ Database test failed:', error);
    process.exit(1);
  } finally {
    await disconnectDatabases();
    process.exit(0);
  }
}

testDatabases();