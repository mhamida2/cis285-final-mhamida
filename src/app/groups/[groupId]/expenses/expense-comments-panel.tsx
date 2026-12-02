'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { trpc } from '@/trpc/client'
import { AppRouterOutput } from '@/trpc/routers/_app'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'

type Participant = NonNullable<
  AppRouterOutput['groups']['get']['group']
>['participants'][number]

export function ExpenseCommentsPanel({
  groupId,
  expenseId,
  participants,
}: {
  groupId: string
  expenseId: string
  participants: Participant[]
}) {
  const t = useTranslations('ExpenseComments')
  const locale = useLocale()
  const [authorId, setAuthorId] = useState(participants[0]?.id ?? '')
  const [body, setBody] = useState('')
  const [postError, setPostError] = useState(false)
  const utils = trpc.useUtils()

  const {
    data,
    isLoading: isLoadingComments,
    isError: hasLoadError,
  } = trpc.groups.expenses.listComments.useQuery({ groupId, expenseId })
  const { mutateAsync: addComment, isPending } =
    trpc.groups.expenses.addComment.useMutation()

  const submitComment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPostError(false)
    try {
      await addComment({ groupId, expenseId, authorId, body })
    } catch {
      setPostError(true)
      return
    }

    setBody('')
    void utils.groups.expenses.listComments.invalidate({ groupId, expenseId })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={submitComment} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="expense-comment-author"
              className="text-sm font-medium"
            >
              {t('author')}
            </label>
            <Select value={authorId} onValueChange={setAuthorId}>
              <SelectTrigger id="expense-comment-author">
                <SelectValue placeholder={t('selectAuthor')} />
              </SelectTrigger>
              <SelectContent>
                {participants.map((participant) => (
                  <SelectItem key={participant.id} value={participant.id}>
                    {participant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="expense-comment-body"
              className="text-sm font-medium"
            >
              {t('comment')}
            </label>
            <Textarea
              id="expense-comment-body"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder={t('placeholder')}
              rows={3}
              required
            />
          </div>

          {postError && (
            <p role="alert" className="text-sm text-destructive">
              {t('postError')}
            </p>
          )}

          <Button type="submit" disabled={isPending || !authorId}>
            {isPending ? t('posting') : t('post')}
          </Button>
        </form>

        <div aria-live="polite">
          {isLoadingComments && (
            <p className="text-sm text-muted-foreground">{t('loading')}</p>
          )}
          {hasLoadError && (
            <p role="alert" className="text-sm text-destructive">
              {t('loadError')}
            </p>
          )}
          {data?.comments.length === 0 && (
            <p className="text-sm text-muted-foreground">{t('empty')}</p>
          )}
          {data && data.comments.length > 0 && (
            <ol className="space-y-4">
              {data.comments.map((comment) => (
                <li
                  key={comment.id}
                  className="border-t pt-4 first:border-t-0 first:pt-0"
                >
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{comment.authorName}</span>
                    <time
                      dateTime={comment.createdAt.toISOString()}
                      className="text-sm text-muted-foreground"
                    >
                      {new Intl.DateTimeFormat(locale, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(comment.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words">
                    {comment.body}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
