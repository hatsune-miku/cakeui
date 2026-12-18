import { Accordion, AccordionItem, Avatar, Card, Group, Separator, Tag } from '../../../../src'
import { Section } from '../Section'

export function DetailsDemo() {
  return (
    <Section
      id="details"
      title="容器与折叠"
      subtitle="Group · Avatar · Card · Accordion · Separator"
      code={`<>
  <Group aria-label="工作空间">
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <Avatar name="Lin" shape="circle" aria-hidden="true" />
      Lin 的工作空间
    </div>
  </Group>
  <Card>
    <strong>常见问题</strong>
    <Separator />
    <Accordion>
      <AccordionItem title="样式与主题">引入 @a1knla/cakeui/style.css。</AccordionItem>
    </Accordion>
  </Card>
</>`}
    >
      <Group aria-label="工作空间">
        <div className="demo-row">
          <Avatar name="Lin" shape="circle" aria-hidden="true" />
          <div className="demo-grow">
            Lin 的工作空间<span className="demo-secondary-line">最近更新 · 今天</span>
          </div>
          <Tag tone="accent">个人</Tag>
        </div>
      </Group>
      <Card className="demo-details-card">
        <strong>常见问题</strong>
        <Separator />
        <Accordion>
          <AccordionItem title="样式与主题" name="guide" open>
            引入 @a1knla/cakeui/style.css，使用 CSS 变量调整主题。
          </AccordionItem>
          <AccordionItem title="表格数据" name="guide">
            Table 接受 children，用标准的表头、行和单元格组织内容，数据格式由应用决定。
          </AccordionItem>
          <AccordionItem title="键盘与动效" name="guide">
            支持原生表单操作、方向键切换标签页、Escape 关闭浮层，以及系统的减少动态效果设置。
          </AccordionItem>
        </Accordion>
      </Card>
    </Section>
  )
}
