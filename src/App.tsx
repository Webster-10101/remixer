import { useState, useEffect } from 'react'
import Anthropic from '@anthropic-ai/sdk'
import { database } from './firebase'
import { ref, push, onValue, remove, update } from 'firebase/database'

type RemixType = 'aw-posts' | 'crs-posts'

interface Post {
  id: number;
  content: string;
  saved?: boolean;
}

interface SavedPost {
  id: string;
  content: string;
  type: RemixType;
  timestamp: number;
}

const anthropic = new Anthropic({
  apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY || '',
  dangerouslyAllowBrowser: true
})

const getPromptForRemixType = (type: RemixType, content: string): string => {
  switch (type) {
    case 'aw-posts':
      return `You are a social media expert and ghostwriter. 

You work for a popular blogger, and your job is to take their blog post and come up with 3 LinkedIn posts to share ideas from the post. I should contain a one or two line hook and then the content 

Since you are a ghostwriter, you need to make sure to follow the style, tone, and voice of the blog post as closely as possible.

Please return the posts in a list format, with each on a new line. Do not number the posts or add any numbering. Just return each post on its own line.

Here is the blog post to remix:

${content}`
    case 'crs-posts':
      return `You are a social media expert and ghostwriter. 

You work for a serious research center, and your job is to take their blog post and come up with a variety of tweets to share key ideas from the post. 

Since you are a ghostwriter, you need to make sure to follow the style, tone, and voice of the blog post as closely as possible.

Remember: Tweets cannot be longer than 280 characters.

Please return the tweets in a list format, with each tweet on a new line. Do not number the tweets or add any numbering. Just return each tweet on its own line.

Do not use any hashtags or emojis. Please be carefuly to be professional and not create anything that is not accurate.

Here is the blog post to remix:

${content}`
  }
}

const PostCard = ({ post, onSave, isSaved }: { post: Post; onSave?: () => void; isSaved?: boolean }) => {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(post.content);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed mb-3">{post.content}</p>
      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
          </svg>
          Copy
        </button>
        {onSave && (
          <button
            onClick={onSave}
            className={`text-sm flex items-center gap-2 ${
              isSaved ? 'text-green-600' : 'text-indigo-600 hover:text-indigo-800'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            {isSaved ? 'Saved' : 'Save'}
          </button>
        )}
      </div>
    </div>
  );
};

const SavedPostCard = ({ post, onDelete, onUpdate }: { post: SavedPost; onDelete: () => void; onUpdate: (post: SavedPost) => void }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(post.content);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleSave = () => {
    onUpdate({ ...post, content: editedContent });
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-4">
      {isEditing ? (
        <div className="space-y-3">
          <textarea
            className="input-area h-32"
            value={editedContent}
            onChange={(e) => setEditedContent(e.target.value)}
          />
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="text-sm text-green-600 hover:text-green-800 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Save
            </button>
            <button
              onClick={() => {
                setEditedContent(post.content);
                setIsEditing(false);
              }}
              className="text-sm text-gray-600 hover:text-gray-800 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-gray-700 whitespace-pre-wrap leading-relaxed mb-3">{post.content}</p>
          <div className="flex gap-2">
            <button
              onClick={handleCopy}
              className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
              Copy
            </button>
            <button
              onClick={() => setIsEditing(true)}
              className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Edit
            </button>
            <button
              onClick={onDelete}
              className="text-sm text-red-600 hover:text-red-800 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
};

function App() {
  const [inputText, setInputText] = useState('')
  const [remixType, setRemixType] = useState<RemixType>('aw-posts')
  const [outputText, setOutputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [savedPosts, setSavedPosts] = useState<SavedPost[]>([])
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isNewPostModalOpen, setIsNewPostModalOpen] = useState(false)
  const [newPostContent, setNewPostContent] = useState('')

  useEffect(() => {
    const savedPostsRef = ref(database, 'savedPosts');
    const unsubscribe = onValue(savedPostsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const postsArray = Object.entries(data).map(([id, post]: [string, any]) => ({
          id,
          ...post,
        }));
        setSavedPosts(postsArray.sort((a, b) => b.timestamp - a.timestamp));
      } else {
        setSavedPosts([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleSavePost = async (post: Post) => {
    const savedPostsRef = ref(database, 'savedPosts');
    await push(savedPostsRef, {
      content: post.content,
      type: remixType,
      timestamp: Date.now(),
    });
  };

  const handleDeletePost = async (postId: string) => {
    const postRef = ref(database, `savedPosts/${postId}`);
    await remove(postRef);
  };

  const handleUpdatePost = async (updatedPost: SavedPost) => {
    const postRef = ref(database, `savedPosts/${updatedPost.id}`);
    await update(postRef, {
      content: updatedPost.content,
      timestamp: Date.now(), // Update timestamp to move to top of list
    });
  };

  const handleRemix = async () => {
    setIsLoading(true)
    setError(null)
    setPosts([])
    
    if (!import.meta.env.VITE_ANTHROPIC_API_KEY) {
      setError('API key is missing. Please check your .env file.')
      setIsLoading(false)
      return
    }

    try {
      const prompt = getPromptForRemixType(remixType, inputText)
      
      const message = await anthropic.messages.create({
        model: "claude-3-7-sonnet-20250219",
        max_tokens: 1024,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      })

      if (message.content[0].type === 'text') {
        setOutputText(message.content[0].text)
        // Parse the response into individual posts and clean up any numbers
        const postContents = message.content[0].text
          .split('\n')
          .filter(line => line.trim().length > 0)
          .map((content, index) => ({
            id: index + 1,
            content: content.trim().replace(/^\d+\.\s*/, '') // Remove leading numbers and dots
          }));
        setPosts(postContents);
      } else {
        setError('Received unexpected response format from Claude')
      }
    } catch (err) {
      console.error('Error calling Claude API:', err)
      if (err instanceof Error) {
        setError(`API Error: ${err.message}`)
      } else {
        setError('Failed to remix the content. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateNewPost = async () => {
    if (!newPostContent.trim()) return;
    
    const savedPostsRef = ref(database, 'savedPosts');
    await push(savedPostsRef, {
      content: newPostContent.trim(),
      type: remixType,
      timestamp: Date.now(),
    });
    
    setNewPostContent('');
    setIsNewPostModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white py-12 px-4">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900">Content Remixer</h1>
          <p className="text-gray-600">Transform your text with AI-powered remixing</p>
        </div>
        
        <div className="flex gap-8">
          <div className={`flex-1 space-y-6 ${isSidebarCollapsed ? 'max-w-3xl mx-auto' : ''}`}>
            <div className="space-y-2">
              <label htmlFor="input" className="block text-sm font-medium text-gray-700">Your Content</label>
              <textarea
                id="input"
                className="input-area"
                placeholder="Paste your content here..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
            </div>
            
            <div className="flex gap-4">
              <div className="flex-1 space-y-2">
                <label htmlFor="remix-type" className="block text-sm font-medium text-gray-700">Remix Style</label>
                <select
                  id="remix-type"
                  className="select-input"
                  value={remixType}
                  onChange={(e) => setRemixType(e.target.value as RemixType)}
                >
                  <option value="aw-posts">AW Posts</option>
                  <option value="crs-posts">CRS Posts</option>
                </select>
              </div>
              
              <div className="flex items-end">
                <button
                  className="primary-button"
                  onClick={handleRemix}
                  disabled={!inputText || isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                      </svg>
                      Remixing...
                    </span>
                  ) : 'Remix'}
                </button>
              </div>
            </div>
            
            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 animate-fade-in">
                <div className="flex items-center gap-2">
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
                  </svg>
                  {error}
                </div>
              </div>
            )}
            
            {posts.length > 0 && !error && (
              <div className="space-y-4 animate-fade-in">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Generated {remixType === 'aw-posts' ? 'LinkedIn Posts' : 'Tweets'}</h2>
                <div className="grid grid-cols-2 gap-4">
                  {posts.map(post => (
                    <PostCard 
                      key={post.id} 
                      post={post} 
                      onSave={() => handleSavePost(post)}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={`${isSidebarCollapsed ? 'w-12' : 'w-96'} border-l border-gray-200 pl-8 relative transition-all duration-300 min-h-screen`}>
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="absolute -left-3 top-1/2 transform -translate-y-1/2 bg-white border border-gray-200 rounded-full p-1 hover:bg-gray-50 z-10"
            >
              <svg
                className={`w-4 h-4 text-gray-600 transition-transform duration-300 ${isSidebarCollapsed ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
            
            {!isSidebarCollapsed && (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">Saved Posts</h2>
                  <button
                    onClick={() => setIsNewPostModalOpen(true)}
                    className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    New Post
                  </button>
                </div>
                <div className="space-y-4 h-[calc(100vh-8rem)] overflow-y-auto">
                  {savedPosts.map(post => (
                    <SavedPostCard 
                      key={post.id} 
                      post={post} 
                      onDelete={() => handleDeletePost(post.id)}
                      onUpdate={handleUpdatePost}
                    />
                  ))}
                  {savedPosts.length === 0 && (
                    <p className="text-gray-500 text-center py-4">No saved posts yet</p>
                  )}
                </div>

                {/* New Post Modal */}
                {isNewPostModalOpen && (
                  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-xl p-6 max-w-2xl w-full mx-4">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">Create New Post</h3>
                        <button
                          onClick={() => setIsNewPostModalOpen(false)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <label htmlFor="post-type" className="block text-sm font-medium text-gray-700 mb-1">
                            Post Type
                          </label>
                          <select
                            id="post-type"
                            className="select-input"
                            value={remixType}
                            onChange={(e) => setRemixType(e.target.value as RemixType)}
                          >
                            <option value="aw-posts">AW Posts</option>
                            <option value="crs-posts">CRS Posts</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="new-post-content" className="block text-sm font-medium text-gray-700 mb-1">
                            Post Content
                          </label>
                          <textarea
                            id="new-post-content"
                            className="input-area h-40"
                            placeholder="Write your post here..."
                            value={newPostContent}
                            onChange={(e) => setNewPostContent(e.target.value)}
                          />
                        </div>
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={() => setIsNewPostModalOpen(false)}
                            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleCreateNewPost}
                            disabled={!newPostContent.trim()}
                            className="primary-button"
                          >
                            Create Post
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
