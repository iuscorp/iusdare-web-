import React from "react";
import { Composition } from "remotion";
import { Edit, calcEdit } from "./Edit";

export const Root: React.FC = () => (
  <Composition id="Edit" component={Edit} calculateMetadata={calcEdit} durationInFrames={30} fps={30} width={1080} height={1920} defaultProps={{ plan: "plans/trial3-a-vertical.json" }} />
);
