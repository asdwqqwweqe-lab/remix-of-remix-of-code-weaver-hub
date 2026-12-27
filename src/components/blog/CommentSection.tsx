import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useBlogStore } from '@/store/blogStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MessageSquare, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import AdvancedCommentEditor from './AdvancedCommentEditor';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface CommentSectionProps {
  postId: string;
}

// Simple markdown renderer for comments
const renderMarkdown = (text: string) => {
  // Escape first: comment bodies are user input and this output is injected
  // with dangerouslySetInnerHTML, so raw HTML used to execute as-is.
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  return escaped
    // Code blocks
    .replace(/```([\s\S]*?)```/g, '<pre class="bg-muted p-2 rounded my-2 overflow-x-auto text-sm"><code>$1</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code class="bg-muted px-1 rounded text-sm">$1</code>')
    // Bold
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">$1</a>')
    // Line breaks
    .replace(/\n/g, '<br />');
};

const CommentSection = ({ postId }: CommentSectionProps) => {
  const { t } = useTranslation();
  const { addComment, getCommentsByPost, deleteComment } = useBlogStore();
  const postComments = getCommentsByPost(postId).filter(c => c.status === 'approved');

  const [content, setContent] = useState('');

  const handleSubmit = () => {
    if (!content.trim()) {
      toast.error(t('comments.requiredFields'));
      return;
    }

    addComment({
      postId,
      authorName: t('comments.anonymous'),
      content: content.trim(),
      status: 'approved',
    });

    setContent('');
    toast.success(t('comments.submittedDirect'));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          {t('comments.title')} ({postComments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Comment Form */}
        <AdvancedCommentEditor
          value={content}
          onChange={setContent}
          onSubmit={handleSubmit}
          placeholder={t('comments.yourComment')}
        />

        {/* Comments List */}
        {postComments.length > 0 && (
          <div className="space-y-4 pt-4 border-t">
            {postComments.map((comment) => (
              <div key={comment.id} className="p-4 rounded-lg bg-muted">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{comment.authorName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(comment.createdAt), 'PPp')}
                    </span>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button aria-label="Delete" variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            {t('comments.deleteTitle') || 'حذف التعليق'}
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {t('comments.deleteConfirm') || 'هل أنت متأكد من حذف هذا التعليق؟'}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t('common.cancel') || 'إلغاء'}</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => {
                              deleteComment(comment.id);
                              toast.success(t('comments.deleted') || 'تم حذف التعليق');
                            }}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {t('common.delete') || 'حذف'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                <div 
                  className="text-sm prose prose-sm max-w-none dark:prose-invert"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(comment.content) }}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CommentSection;
