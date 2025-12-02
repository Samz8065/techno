import { BoardPage } from '@/app/components/board/board-page';

interface PageProps {
  params: Promise<{
    workspaceId: string;
    projectId: string;
    boardId: string;
  }>;
}

export default async function BoardDetailPage({ params }: PageProps) {
  const { boardId } = await params;
  return <BoardPage boardId={boardId} />;
}
