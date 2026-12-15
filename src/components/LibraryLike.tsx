import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { Api, getToken, parseApiError } from "@/lib/api";
import { toast } from "@/lib/toast";

export function LibraryLike({ userId, initialLikes }: { userId: string; initialLikes: number }) {
  const token = getToken();
  const queryClient = useQueryClient();
  const queryKey = ["library-like", userId, token];
  const vote = useQuery({
    queryKey,
    enabled: !!token,
    retry: false,
    queryFn: ({ signal }) => Api.libraryLike(userId, token!, signal),
  });
  const change = useMutation({
    mutationFn: (liked: boolean) => Api.setLibraryLike(userId, token!, liked),
    onSuccess: (value) => {
      queryClient.setQueryData(queryKey, value);
      void queryClient.invalidateQueries({ queryKey: ["community-libraries"] });
    },
    onError: (error) => toast(parseApiError(error, "Could not update your like.").message, "error"),
  });
  const likes = vote.data?.likes ?? initialLikes;
  const likesLabel = likes.toLocaleString() + (likes === 1 ? " like" : " likes");
  const signInNeeded = !token || parseApiError(vote.error).status === 401;
  const liked = vote.data?.liked ?? false;

  return (
    <div className="library-like">
      {signInNeeded ? (
        <Link className="btn btn--sm" to="/login"><Heart size={16} aria-hidden /> Sign in to like</Link>
      ) : vote.isError ? (
        <button className="btn btn--sm" onClick={() => void vote.refetch()}>Retry likes</button>
      ) : (
        <button className="btn btn--sm" aria-pressed={liked} disabled={!vote.data || change.isPending}
          onClick={() => change.mutate(!liked)}>
          <Heart size={16} fill={liked ? "currentColor" : "none"} aria-hidden />
          {liked ? "Liked" : "Like"}
        </button>
      )}
      <span className="small muted" aria-live="polite">{likesLabel}</span>
    </div>
  );
}
