import { useState } from 'react'
import Anthropic from '@anthropic-ai/sdk'

type RemixType = 'aw-posts' | 'crs-posts'

interface Post {
  id: number;
  content: string;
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

const PostCard = ({ post }: { post: Post }) => {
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
      <button
        onClick={handleCopy}
        className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-2"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
        </svg>
        Copy to clipboard
      </button>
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 to-white py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900">Content Remixer</h1>
          <p className="text-gray-600">Transform your text with AI-powered remixing</p>
        </div>
        
        <div className="space-y-6">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {posts.map(post => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
