export interface ReadingRole {
  name: string;
  title: string;
  line: string;
}

export interface ReadingCaption {
  id: string;
  line: string;
}

export interface ReadingResponse {
  source: 'ai' | 'template';
  vibeTitle: string;
  vibeLine: string;
  roles: ReadingRole[];
  captions: ReadingCaption[];
}
