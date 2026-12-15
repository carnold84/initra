import { Link } from "@tanstack/react-router";
import { FileQuestionMark } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./ui/empty";

export function NotFound() {
  return (
    <div className="flex grow h-full w-full justify-center items-center">
      <Card className="max-w-sm">
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileQuestionMark />
              </EmptyMedia>
              <EmptyTitle>
                We couldn't find what you were looking for.
              </EmptyTitle>
              <EmptyDescription>
                Try a different page or a different project.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent className="flex-row justify-center gap-2">
              <Button
                nativeButton={false}
                render={<Link to="/">Home</Link>}
              ></Button>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    </div>
  );
}
