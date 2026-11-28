import { ProjectRecord } from '../../types';

// 日常练习作品（用于作品集列表，目前为空）
export const PRACTICE_DATA: ProjectRecord[] = [];

// 日常练习展示数据（用于瀑布流展示）
export const PRACTICE_ITEMS = [
  { id: 'practice_1', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/1月8日.mp4' },
  { id: 'practice_2', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(1)(1)-1.mp4' },
  { id: 'practice_3', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(1)(2)-1.mp4' },
  { id: 'practice_4', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(1)(4)-1.mp4' },
  { id: 'practice_5', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(1)(5)-1.mp4' },
  { id: 'practice_6', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(1)-1.mp4' },
  { id: 'practice_7', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(2)(1)-2.mp4' },
  { id: 'practice_8', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/new01.mp4' },
  { id: 'practice_9', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/new02.mp4' },
  { id: 'practice_11', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(7).mp4' },
  { id: 'practice_12', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(8).mp4' },
  { id: 'practice_13', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月23日%20(9).mp4' },
  { id: 'practice_14', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月25日(1).mp4' },
  { id: 'practice_15', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月26日-1.mp4' },
  { id: 'practice_16', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月26日-2.mp4' },
  { id: 'practice_17', type: 'video', url: 'github.com/Qitm2333/MyDesignAssets/blob/main/practice/7月26日-3.mp4' }
] as const;

export const PRACTICE_LAYOUT = 'grid-5';
